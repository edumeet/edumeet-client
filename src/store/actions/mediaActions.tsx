import { getEncodings, getScreenshareVideoConstrains, getVideoConstrains } from '../../utils/encodingsHandler';
import { BackgroundConfig, BackgroundType, Resolution } from '../../utils/types';
import { meActions } from '../slices/meSlice';
import { settingsActions } from '../slices/settingsSlice';
import { AppThunk } from '../store';
import { roomActions } from '../slices/roomSlice';
import { Logger } from '../../utils/Logger';
import { isIpadWithMacUserAgent } from '../../utils/deviceInfo';
import { nextCamera } from '../../utils/nextCamera';
import { VideoBackgroundError } from '../../utils/videoBackgroundError';
import { videoBackgroundFailedLabel } from '../../components/translated/translatedComponents';
import { ImageKeys } from '../../services/clientImageService';
import { notificationsActions } from '../slices/notificationsSlice';
import { uiActions } from '../slices/uiSlice';
// The room server rejects a produce request for a source the peer's role is not
// allowed to share. The permissions arrive (as permissionAdded notifications)
// before roomReady, so they are already in the store by the time we auto-start
// media on join, and we can skip the produce entirely instead of letting it fail.
import {
	audioPermissionSelector,
	extraVideoPermissionSelector,
	makeDeviceTypeSelector,
	screenPermissionSelector,
	videoPermissionSelector,
} from '../selectors';

const logger = new Logger('MediaActions');

type MediaKind = 'camera' | 'microphone' | 'screen';

const UNAVAILABLE_DEVICE_ERRORS = [ 'NotReadableError', 'TrackStartError', 'NotFoundError', 'OverconstrainedError', 'AbortError' ];

const replacesRemovedMicSelector = makeDeviceTypeSelector({ phone: true, tablet: true, computer: false });

const isUnavailableDevice = (error: unknown): boolean =>
	UNAVAILABLE_DEVICE_ERRORS.includes(String((error as { name?: unknown } | null)?.name));

const hasEnded = (track: MediaStreamTrack | null | undefined): boolean => track?.readyState === 'ended';

const PAGE_SHOWN_GRACE_MS = 3000;

let pageShownAt = 0;
let watchingPageShown = false;

const watchPageShown = (): void => {
	if (watchingPageShown) return;

	watchingPageShown = true;
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible') pageShownAt = Date.now();
	});
};

function showMediaErrorToast(
	// eslint-disable-next-line no-unused-vars
	dispatch: (...args: unknown[]) => unknown,
	error: unknown,
	kind: MediaKind
): boolean {
	const enqueueToast = (message: string, variant: 'error' | 'info'): void => {
		dispatch(
			notificationsActions.enqueueNotification({
				message,
				options: { variant }
			})
		);
	};

	if (error instanceof VideoBackgroundError) {
		enqueueToast(videoBackgroundFailedLabel(), 'error');

		return true;
	}

	let name: string | undefined;
	let message: string | undefined;
	let constraint: string | undefined;

	if (error instanceof DOMException) {
		name = error.name;
		message = error.message;

		const maybeConstraint = (error as unknown as { constraint?: unknown }).constraint;

		if (typeof maybeConstraint === 'string') constraint = maybeConstraint;
	} else if (typeof error === 'string') {
		message = error;
	} else if (error && typeof error === 'object') {
		const obj = error as Record<string, unknown>;

		if (typeof obj.name === 'string') name = obj.name;

		if (typeof obj.message === 'string') message = obj.message;

		if (typeof obj.constraint === 'string') constraint = obj.constraint;
	}

	// User cancelled / denied
	if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
		if (kind === 'screen') {
			enqueueToast('Screen sharing cancelled.', 'info');

			return true;
		}

		enqueueToast('Permission denied. Please allow access in your browser settings.', 'error');

		return true;
	}

	// Some browsers use AbortError for cancelling screenshare picker
	if (kind === 'screen' && name === 'AbortError') {
		enqueueToast('Screen sharing cancelled.', 'info');

		return true;
	}

	// Device/capture busy or cannot start.
	// Firefox throws AbortError (message: "Starting video/audio input failed")
	// where Chrome/Edge throw NotReadableError.
	if (
		name === 'NotReadableError' || name === 'TrackStartError' ||
		(name === 'AbortError' && kind !== 'screen')
	) {
		const what = kind === 'microphone' ? 'Microphone' : kind === 'camera' ? 'Camera' : 'Screen sharing';

		enqueueToast(`${what} is already in use or could not start.`, 'error');

		return true;
	}

	// No device / no sources
	if (name === 'NotFoundError') {
		const what = kind === 'microphone' ? 'microphone' : kind === 'camera' ? 'camera' : 'screen source';

		enqueueToast(`No ${what} found.`, 'error');

		return true;
	}

	// Constraints can’t be satisfied (often stale deviceId)
	if (name === 'OverconstrainedError') {
		const details = constraint ? ` (constraint: ${constraint})` : '';

		enqueueToast(`Selected device/settings can’t be satisfied. Try selecting a different device.${details}`, 'error');

		return true;
	}

	// Fallback
	if (message && message.trim().length > 0) {
		enqueueToast(message, 'error');

		return true;
	}

	return false;
}

interface UpdateDeviceOptions {
	newDeviceId?: string;
	updateSelection?: boolean;
}

interface UpdateMicOptions extends UpdateDeviceOptions {
	startMuted?: boolean;
}

interface AudioSettings {
	autoGainControl?: boolean;
	echoCancellation?: boolean;
	noiseSuppression?: boolean;
	sampleRate?: number;
	channelCount?: number;
	sampleSize?: number;
	opusStereo?: boolean;
	opusDtx?: boolean;
	opusFec?: boolean;
	opusPtime?: number;
	opusMaxPlaybackRate?: number;
}

interface VideoSettings {
	resolution?: Resolution;
	frameRate?: number;
}

interface ScreenshareSettings {
	screenSharingResolution?: Resolution;
	screenSharingFrameRate?: number;
}

let hasInitalAudioUpdatedDevices = false;
let hasPostAudioUpdatedDevices = false;
let hasInitalVideoUpdatedDevices = false;
let hasPostVideoUpdatedDevices = false;

let initialUpdateDevicesPromise: Promise<void> | undefined;
let postUpdateDevicesPromise: Promise<void> | undefined;

export const startTranscription = (): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ mediaService }
) => {
	dispatch(roomActions.updateRoom({ startTranscriptionInProgress: true }));

	try {
		await mediaService.startTranscription();
	} catch (error) {
		logger.error('startTranscription() | failed: %o', error);
	} finally {
		dispatch(roomActions.updateRoom({ startTranscriptionInProgress: false }));
	}
};

export const stopTranscription = (): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ mediaService }
): Promise<void> => {
	dispatch(roomActions.updateRoom({ startTranscriptionInProgress: true }));

	try {
		mediaService.stopTranscription();
	} catch (error) {
		logger.error('stopTranscription() | failed: %o', error);
	} finally {
		dispatch(roomActions.updateRoom({ startTranscriptionInProgress: false }));
	}
};

const releasePreviewMicInBackground = (track: MediaStreamTrack): AppThunk<void> => (
	dispatch,
	getState,
	{ mediaService, deviceService }
): void => {
	const { os } = getState().me.browser;

	if (os !== 'android' && os !== 'ios' && !isIpadWithMacUserAgent()) return;

	const onHidden = (): void => {
		if (document.visibilityState !== 'hidden') return;

		document.removeEventListener('visibilitychange', onHidden);

		if (mediaService.previewMicTrack !== track || getState().signaling.state !== 'new') return;

		dispatch(stopPreviewMic());

		const request = mediaService.previewMicRequest;

		const onShown = async (): Promise<void> => {
			if (document.visibilityState !== 'visible') return;

			document.removeEventListener('visibilitychange', onShown);

			await deviceService.updateMediaDevices();

			if (mediaService.previewMicRequest !== request || getState().signaling.state !== 'new') return;

			dispatch(updatePreviewMic({ newDeviceId: getState().settings.selectedAudioDevice }));
		};

		document.addEventListener('visibilitychange', onShown);
	};

	document.addEventListener('visibilitychange', onHidden);
	onHidden();
};

/**
 * This thunk action updates the preview audio track
 * with whatever contraints are set in the store. It may
 * also start or restart the track in the process.
 *
 * @param options - Options.
 * @returns {AppThunk<Promise<void>>} Promise.
 */
export const updatePreviewMic = ({
	newDeviceId,
	updateSelection = false
}: UpdateDeviceOptions = {
	updateSelection: false
}): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, deviceService }
) => {
	logger.debug('updatePreviewMic()');

	dispatch(meActions.setAudioInProgress(true));

	let track: MediaStreamTrack | undefined | null;
	const replace = Boolean(mediaService.previewMicTrack);
	const request = ++mediaService.previewMicRequest;

	try {
		const {
			autoGainControl,
			echoCancellation,
			noiseSuppression,
			sampleRate,
			channelCount,
			sampleSize,
		} = getState().settings;

		if (!hasInitalAudioUpdatedDevices) {
			initialUpdateDevicesPromise = deviceService.updateMediaDevices();
			hasInitalAudioUpdatedDevices = true;

			await initialUpdateDevicesPromise;
		}

		const deviceId = deviceService.getDeviceId(newDeviceId, 'audioinput');

		if (!deviceId) logger.warn('updatePreviewMic() no audio devices');

		if (replace) {
			const { previewMicTrackId } = getState().me;

			if (previewMicTrackId) {
				mediaService.previewMicTrack?.stop();
				mediaService.previewMicTrack = null;

				dispatch(meActions.setPreviewMicTrackId());
			}
		}

		const stream = await navigator.mediaDevices.getUserMedia({
			audio: {
				deviceId: { exact: deviceId },
				sampleRate,
				channelCount,
				autoGainControl,
				echoCancellation,
				noiseSuppression,
				sampleSize
			}
		});

		([ track ] = stream.getAudioTracks());

		if (!track) throw new Error('no mic track');

		if (!hasPostAudioUpdatedDevices) {
			postUpdateDevicesPromise = deviceService.updateMediaDevices();
			hasPostAudioUpdatedDevices = true;

			await postUpdateDevicesPromise;
		}

		if (updateSelection) {
			const { deviceId: trackDeviceId } = track.getSettings();

			dispatch(settingsActions.setSelectedAudioDevice(trackDeviceId));
		}

		if (request !== mediaService.previewMicRequest) {
			logger.debug('updatePreviewMic() preview no longer wanted, stopping its track');
			track.stop();

			return;
		}

		mediaService.previewMicTrack = track;
		dispatch(meActions.setPreviewMicTrackId(track.id));
		dispatch(releasePreviewMicInBackground(track));
	} catch (error) {
		logger.error('updatePreviewMic() [error:%o]', error);
		showMediaErrorToast(dispatch, error, 'microphone');

		deviceService.updateMediaDevices();

	} finally {
		dispatch(meActions.setAudioInProgress(false));
	}
};

/**
 * This thunk action stops the preview audio track.
 *
 * @param options - Options.
 * @returns {void}
 */
export const stopPreviewMic = (): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService }
) => {
	logger.debug('stopPreviewMic()');

	mediaService.previewMicRequest++;

	const { previewMicTrackId } = getState().me;

	if (previewMicTrackId) {
		dispatch(meActions.setAudioInProgress(true));
		dispatch(meActions.setPreviewMicTrackId());

		mediaService.previewMicTrack?.stop();
		mediaService.previewMicTrack = null;

		dispatch(meActions.setAudioInProgress(false));
	}
};

/**
 * This thunk action updates the preview video track
 * with whatever contraints are set in the store. It may
 * also start or restart the track in the process.
 *
 * @param options - Options.
 * @returns {Promise<void>} Promise.
 */
export const updatePreviewWebcam = ({
	newDeviceId,
	updateSelection = false
}: UpdateDeviceOptions = {
	updateSelection: false
}): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, deviceService, effectsService }
) => {
	logger.debug('updatePreviewWebcam()');

	dispatch(meActions.setVideoInProgress(true));

	let track: MediaStreamTrack | undefined | null;
	const replace = Boolean(mediaService.previewWebcamTrack);
	const request = ++mediaService.previewWebcamRequest;

	try {
		const {
			aspectRatio,
			resolution,
			frameRate,
		} = getState().settings;

		if (!hasInitalVideoUpdatedDevices) {
			initialUpdateDevicesPromise = deviceService.updateMediaDevices();
			hasInitalVideoUpdatedDevices = true;

			await initialUpdateDevicesPromise;
		}

		const deviceId = deviceService.getDeviceId(newDeviceId, 'videoinput');

		if (!deviceId)
			logger.warn('updatePreviewWebcam() no webcam devices');

		if (replace) {
			mediaService.previewWebcamTrack?.stop();
			effectsService.stop(mediaService.previewWebcamTrack?.id);
			mediaService.previewWebcamTrack = null;
			dispatch(meActions.setPreviewWebcamTrackId());
		}

		const lastSelectedVideoDevice = deviceService.getDeviceId(getState().settings.selectedVideoDevice, 'videoinput');

		let videoOptions = {
			deviceId: { exact: deviceId },
			...getVideoConstrains(resolution, aspectRatio),
			frameRate
		};

		if (!newDeviceId && lastSelectedVideoDevice) {
			videoOptions = {
				deviceId: { exact: lastSelectedVideoDevice },
				...getVideoConstrains(resolution, aspectRatio),
				frameRate
			};
		}

		logger.debug('updatePreviewWebcam() getUserMedia constraints %o', { video: videoOptions });

		const stream = await navigator.mediaDevices.getUserMedia({
			video: videoOptions
		});

		([ track ] = stream.getVideoTracks());

		if (!track) throw new Error('no webcam track');

		const camera = track;
		const { deviceId: gotDeviceId, width: gotWidth, height: gotHeight, frameRate: gotFrameRate, aspectRatio: gotAspectRatio, facingMode: gotFacingMode } = track.getSettings();

		logger.debug('updatePreviewWebcam() getUserMedia actual track %o', { deviceId: gotDeviceId, width: gotWidth, height: gotHeight, frameRate: gotFrameRate, aspectRatio: gotAspectRatio, facingMode: gotFacingMode });

		if (updateSelection) {
			dispatch(settingsActions.setSelectedVideoDevice(gotDeviceId));
		}

		const videoBackgroundEffect = await dispatch(restoreVideoBackground());

		if (videoBackgroundEffect && videoBackgroundEffect?.type !== BackgroundType.NONE) {
			track = await effectsService.applyEffect(track, videoBackgroundEffect);
		}

		if (!hasPostVideoUpdatedDevices) {
			postUpdateDevicesPromise = deviceService.updateMediaDevices();
			hasPostVideoUpdatedDevices = true;

			await postUpdateDevicesPromise;
		}

		if (request !== mediaService.previewWebcamRequest) {
			logger.debug('updatePreviewWebcam() preview no longer wanted, stopping its track');
			track.stop();
			effectsService.stop(track.id);

			return;
		}

		mediaService.previewWebcamTrack = track;
		dispatch(meActions.setPreviewWebcamDeviceId(gotDeviceId));
		dispatch(meActions.setPreviewWebcamTrackId(track.id));
		dispatch(watchPreviewCamera(camera, track));
	} catch (error) {
		if (track) {
			track.stop();
			effectsService.stop(track.id);
		}

		logger.error('updatePreviewWebcam() [error:%o]', error);
		showMediaErrorToast(dispatch, error, 'camera');

		if (request === mediaService.previewWebcamRequest && getState().room.state !== 'joined') dispatch(meActions.setVideoMuted(true));

		deviceService.updateMediaDevices();
	} finally {
		dispatch(meActions.setVideoInProgress(false));
	}
};

/**
 * This thunk action stops the preview video track.
 *
 * @param options - Options.
 * @returns {void}
 */
export const stopPreviewWebcam = (): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, effectsService }
) => {
	logger.debug('stopPreviewWebcam()');

	mediaService.previewWebcamRequest++;

	const { previewWebcamTrackId } = getState().me;

	if (previewWebcamTrackId) {
		const track = mediaService.previewWebcamTrack;

		dispatch(meActions.setVideoInProgress(true));
		dispatch(meActions.setPreviewWebcamTrackId());

		if (track) {
			track.stop();
			effectsService.stop(track.id);
			mediaService.previewWebcamTrack = null;
		}

		dispatch(meActions.setVideoInProgress(false));
	}
};

const watchPreviewCamera = (camera: MediaStreamTrack, preview: MediaStreamTrack): AppThunk<void> => (
	dispatch,
	getState,
	{ mediaService }
): void => {
	watchPageShown();

	const restart = (): void => {
		if (mediaService.previewWebcamTrack !== preview) return;
		if (getState().room.state === 'joined') {
			dispatch(stopPreviewWebcam());

			return;
		}

		logger.debug('watchPreviewCamera() the camera ended while the page was in the background, starting the preview again');
		dispatch(updatePreviewWebcam({ newDeviceId: getState().me.previewWebcamDeviceId }));
	};

	camera.addEventListener('ended', () => {
		if (mediaService.previewWebcamTrack !== preview) return;

		if (document.visibilityState === 'hidden') {
			const onShown = (): void => {
				if (document.visibilityState !== 'visible') return;

				document.removeEventListener('visibilitychange', onShown);
				restart();
			};

			document.addEventListener('visibilitychange', onShown);
		} else if (Date.now() - pageShownAt < PAGE_SHOWN_GRACE_MS) {
			restart();
		} else {
			logger.debug('watchPreviewCamera() the camera ended, stopping the preview');
			dispatch(stopPreviewWebcam());
			if (getState().room.state !== 'joined') dispatch(meActions.setVideoMuted(true));
		}
	}, { once: true });
};

/**
 * This thunk action updates the audio settings in the store,
 * stops the preview audio track, starts/restarts the main audio
 * track and starts/restarts the preview audio track.
 *
 * @param settings - Settings.
 * @returns {Promise<void>} Promise.
 */
export const updateAudioSettings = (
	settings: AudioSettings = {}
): AppThunk<Promise<void>> => async (
	dispatch,
	getState
) => {
	logger.debug('updateAudioSettings()');

	const micEnabled = getState().me.micEnabled;
	const audioMuted = getState().me.audioMuted;

	dispatch(settingsActions.updateSettings(settings));
	dispatch(meActions.setMicEnabled(false));
	dispatch(stopMic());

	if (micEnabled) await dispatch(updateMic({ startMuted: audioMuted }));
};

const replaceRemovedMic = (removedDeviceId?: string): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ deviceService }
) => {
	if (document.visibilityState === 'hidden') return;

	await deviceService.updateMediaDevices();

	const { devices, lostAudio } = getState().me;
	const microphones = devices.filter(({ kind }) => kind === 'audioinput');

	if (!lostAudio || !microphones.length || microphones.some(({ deviceId }) => deviceId === removedDeviceId)) return;

	logger.debug('replaceRemovedMic() the microphone was removed, opening another one');

	await dispatch(updateMic());
};

/**
 * This thunk action starts/restarts the main audio track.
 * It will use the MediaService to create the Producer from it
 * which will send it to the server.
 *
 * @param options - Options.
 * @returns {Promise<void>} Promise.
 */
export const updateMic = ({ newDeviceId, startMuted = false }: UpdateMicOptions = {}): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, deviceService }
) => {
	logger.debug('updateMic() [newDeviceId:%s]', newDeviceId);

	if (!audioPermissionSelector(getState())) {
		logger.debug('updateMic() role is not allowed to share audio, not producing');

		return;
	}

	dispatch(meActions.setAudioInProgress(true));

	const start = !mediaService.mediaSenders['mic'].running;
	const replace = mediaService.mediaSenders['mic'].running && Boolean(newDeviceId);
	// A microphone that is on but muted comes back muted, whoever starts it again (reconnect, device pick).
	const startsMuted = start && (startMuted || (getState().me.micEnabled && getState().me.audioMuted));
	const wasLost = getState().me.lostAudio;

	let track: MediaStreamTrack | null = null;
	let resumesLostMic = false;

	try {
		const canSendMic = getState().me.canSendMic;

		if (!canSendMic) throw new Error('cannot produce audio');

		const deviceId = deviceService.getDeviceId(newDeviceId ?? getState().settings.selectedAudioDevice, 'audioinput');

		if (!deviceId) logger.warn('no audio devices');

		const {
			autoGainControl,
			echoCancellation,
			noiseSuppression,
			sampleRate,
			channelCount,
			sampleSize,
			opusStereo,
			opusDtx,
			opusFec,
			opusPtime,
			opusMaxPlaybackRate
		} = getState().settings;

		if (start || replace) {
			if (start) track = mediaService.previewMicTrack;

			if (hasEnded(track)) {
				logger.debug('updateMic() the preview microphone has ended, opening the microphone again');
				mediaService.previewMicTrack = null;
				dispatch(meActions.setPreviewMicTrackId());
				track = null;
			}

			if (!track) {
				const audioConstraints = {
					sampleRate,
					channelCount,
					autoGainControl,
					echoCancellation,
					noiseSuppression,
					sampleSize
				};
				let stream: MediaStream;

				try {
					stream = await navigator.mediaDevices.getUserMedia({
						audio: { deviceId: { exact: deviceId }, ...audioConstraints }
					});
				} catch (error) {
					// Only when turning the microphone on, never for a switch the user asked for.
					if (newDeviceId || !isUnavailableDevice(error)) throw error;

					logger.debug('updateMic() the selected microphone cannot be opened, using the default one [error:%o]', error);

					stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
				}

				([ track ] = stream.getAudioTracks());
			}

			if (!track) throw new Error('no mic track');

			const isPreview = track === mediaService.previewMicTrack;

			// If we are taking the preview track we need to remove it from the media service
			if (isPreview) {
				mediaService.previewMicTrack = null;
				dispatch(meActions.setPreviewMicTrackId());
			}

			if (wasLost && !getState().me.lostAudio) {
				logger.debug('updateMic() the lost microphone was turned off meanwhile, not starting it again');
				track.stop();

				return;
			}

			const { deviceId: trackDeviceId } = track.getSettings();

			if (replacesRemovedMicSelector(getState())) {
				track.addEventListener('ended', () => dispatch(replaceRemovedMic(trackDeviceId)), { once: true });
			}

			if (replace && !mediaService.mediaSenders['mic'].running) {
				if (!getState().me.lostAudio) {
					logger.debug('updateMic() the microphone was stopped during the switch, not starting it again');
					track.stop();
					dispatch(settingsActions.setSelectedAudioDevice(trackDeviceId));

					return;
				}

				resumesLostMic = true;
			}

			if (mediaService.mediaSenders['mic'].running) {
				await mediaService.mediaSenders['mic'].replaceTrack(track);
			} else {
				await mediaService.mediaSenders['mic'].start({
					track,
					zeroRtpOnPause: true,
					codecOptions: {
						opusStereo: opusStereo,
						opusFec: opusFec,
						opusDtx: opusDtx,
						opusMaxPlaybackRate: opusMaxPlaybackRate,
						opusPtime: opusPtime
					},
					appData: { source: 'mic' }
				}, { paused: startsMuted });
			}

			dispatch(settingsActions.setSelectedAudioDevice(trackDeviceId));

			if (!mediaService.mediaSenders['mic'].running) {
				logger.debug('updateMic() the microphone was stopped while the new track was attached');

				return;
			}
		} else {
			await mediaService.mediaSenders['mic'].track?.applyConstraints({
				sampleRate,
				channelCount,
				autoGainControl,
				echoCancellation,
				noiseSuppression,
				sampleSize
			});
		}

		dispatch(meActions.setMicTrackId(mediaService.mediaSenders['mic'].track?.id));
		if (start) dispatch(meActions.setAudioMuted(startsMuted));
		else if (resumesLostMic) dispatch(meActions.setAudioMuted(false));
		if (getState().me.lostAudio) dispatch(meActions.setLostAudio(false));
		dispatch(meActions.setMicEnabled(true));
		mediaService.mediaSenders['mic'].volumeWatcher?.setThreshold(getState().settings.noiseThreshold);
	} catch (error) {
		if (replace && !mediaService.mediaSenders['mic'].running) {
			// A reconnect or a moderator stopped the microphone during the switch; they set its state.
			logger.debug('updateMic() the microphone was stopped during the switch [error:%o]', error);
		} else {
			logger.error('updateMic() [error:%o]', error);
			showMediaErrorToast(dispatch, error, 'microphone');

			if (!mediaService.mediaSenders['mic'].running && getState().me.micEnabled) {
				dispatch(meActions.setMicEnabled(false));
				dispatch(meActions.setMicTrackId(undefined));
			}
		}
	} finally {
		dispatch(meActions.setAudioInProgress(false));
	}
};

export const stopMic = (): AppThunk<void> => (
	dispatch,
	_getState,
	{ mediaService }
) => {
	logger.debug('stopMic()');

	mediaService.mediaSenders['mic'].stop();
	dispatch(meActions.setMicEnabled(false));
	dispatch(meActions.setMicTrackId(undefined));
	dispatch(meActions.setAudioMuted(true));
	dispatch(meActions.setLostAudio(false));
};

export const pauseMic = (): AppThunk<void> => (
	dispatch,
	_getState,
	{ mediaService }
) => {
	logger.debug('pauseMic()');

	mediaService.mediaSenders['mic'].pause();
	dispatch(meActions.setAudioMuted(true));
};

export const resumeMic = (): AppThunk<void> => (
	dispatch,
	_getState,
	{ mediaService }
) => {
	logger.debug('resumeMic()');

	mediaService.mediaSenders['mic'].resume();
	dispatch(meActions.setAudioMuted(false));
};

export const toggleMic = (): AppThunk<void> => (dispatch, getState) => {
	const { audioInProgress, micEnabled, audioMuted, canSendMic } = getState().me;

	if (audioInProgress || !audioPermissionSelector(getState()) || !canSendMic) return;
	if (getState().nativeApp.held && (!micEnabled || audioMuted)) return;

	if (!micEnabled) dispatch(updateMic());
	else if (audioMuted) dispatch(resumeMic());
	else dispatch(pauseMic());
};

export const toggleWebcam = (): AppThunk<void> => (dispatch, getState) => {
	const { videoInProgress, canSendWebcam, webcamEnabled } = getState().me;

	if (videoInProgress || !videoPermissionSelector(getState()) || !canSendWebcam) return;

	if (webcamEnabled) dispatch(stopWebcam());
	else dispatch(updateWebcam());
};

export const switchCamera = (): AppThunk<Promise<void>> => async (dispatch, getState) => {
	const { devices, videoInProgress, webcamEnabled } = getState().me;
	const next = nextCamera(devices.filter((device) => device.kind === 'videoinput'), getState().settings.selectedVideoDevice);

	if (!webcamEnabled || videoInProgress || !next) return;

	// Many phones cannot open a second camera while the first one is still open.
	dispatch(stopWebcam());
	await dispatch(updateWebcam({ newDeviceId: next.deviceId }));
};

/**
 * This thunk action updates the video settings in the store,
 * stops the preview video track, starts/restarts the main video
 * track and starts/restarts the preview video track.
 *
 * @param settings - Settings.
 * @returns {Promise<void>} Promise.
 */
export const updateVideoSettings = (settings: VideoSettings = {}): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, effectsService }
) => {
	logger.debug('updateVideoSettings()');

	const webcamEnabled = getState().me.webcamEnabled;
	const havePreviewWebcam = Boolean(getState().me.previewWebcamTrackId);
	const extraVideoEnabled = getState().me.extraVideoEnabled;

	let extraVideoDeviceId: string | undefined;

	if (extraVideoEnabled) {
		const senderTrack = mediaService.mediaSenders['extravideo'].track;

		if (senderTrack) {
			const inputTrack = effectsService.effectTracks.get(senderTrack.id)?.inputTrack;

			try {
				const trackSettings = (inputTrack ?? senderTrack).getSettings() as MediaTrackSettings;

				extraVideoDeviceId = trackSettings.deviceId;
			} catch (error) {
				logger.warn('updateVideoSettings() could not read extra video deviceId', error);
			}
		}
	}

	dispatch(settingsActions.updateSettings(settings));
	dispatch(meActions.setWebcamEnabled(false));
	if (havePreviewWebcam) dispatch(stopPreviewWebcam());

	const previewWebcamRequest = mediaService.previewWebcamRequest;

	if (webcamEnabled) dispatch(stopWebcam());

	if (extraVideoEnabled) {
		dispatch(stopExtraVideo());
	}

	if (webcamEnabled)
		await dispatch(updateWebcam());

	if (havePreviewWebcam && previewWebcamRequest === mediaService.previewWebcamRequest)
		await dispatch(updatePreviewWebcam());

	if (extraVideoEnabled && extraVideoDeviceId) {
		await dispatch(startExtraVideo({ newDeviceId: extraVideoDeviceId }));
	}
};

/**
 * This thunk action starts/restarts the main video track.
 * It will use the MediaService to create the Producer from it
 * which will send it to the server.
 *
 * @param options - Options.
 * @returns {Promise<void>} Promise.
 */
export const updateWebcam = ({ newDeviceId }: UpdateDeviceOptions = {}): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, deviceService, effectsService, config }
) => {
	logger.debug('updateWebcam [newDeviceId:%s]', newDeviceId);

	if (!videoPermissionSelector(getState())) {
		logger.debug('updateWebcam() role is not allowed to share video, not producing');

		return;
	}

	dispatch(meActions.setVideoInProgress(true));

	const start = !mediaService.mediaSenders['webcam'].running;
	const replace = mediaService.mediaSenders['webcam'].running && Boolean(newDeviceId);

	let track: MediaStreamTrack | null = null;

	try {
		const canSendWebcam = getState().me.canSendWebcam;

		if (!canSendWebcam) throw new Error('cannot produce video');

		const {
			aspectRatio,
			resolution,
			frameRate,
			selectedVideoDevice,
		} = getState().settings;

		const deviceId = deviceService.getDeviceId(newDeviceId ?? selectedVideoDevice, 'videoinput');

		if (!deviceId) logger.warn('no webcam devices');

		if (start || replace) {
			if (start) track = mediaService.previewWebcamTrack;

			if (track && hasEnded(effectsService.effectTracks.get(track.id)?.inputTrack ?? track)) {
				logger.debug('updateWebcam() the preview camera has ended, opening the camera again');
				effectsService.stop(track.id);
				track.stop();
				mediaService.previewWebcamTrack = null;
				dispatch(meActions.setPreviewWebcamTrackId());
				track = null;
			}

			if (!track) {
				const videoConstraints = {
					deviceId: { exact: deviceId },
					...getVideoConstrains(resolution, aspectRatio),
					frameRate
				};

				logger.debug('updateWebcam() getUserMedia constraints %o', { video: videoConstraints });

				const stream = await navigator.mediaDevices.getUserMedia({
					video: videoConstraints
				});

				([ track ] = stream.getVideoTracks());
			}

			if (!track) throw new Error('no webcam track');

			const isPreview = track === mediaService.previewWebcamTrack;

			if (isPreview) dispatch(meActions.setPreviewWebcamTrackId());
			const inputTrack = effectsService.effectTracks.get(track.id)?.inputTrack;

			{
				const { deviceId: gotDeviceId, width: gotWidth, height: gotHeight, frameRate: gotFrameRate, aspectRatio: gotAspectRatio, facingMode: gotFacingMode } = (inputTrack ?? track).getSettings();

				logger.debug('updateWebcam() getUserMedia actual track %o', { deviceId: gotDeviceId, width: gotWidth, height: gotHeight, frameRate: gotFrameRate, aspectRatio: gotAspectRatio, facingMode: gotFacingMode, usedPreviewTrack: isPreview });
			}

			const { deviceId: trackDeviceId, width, height } = inputTrack?.getSettings() ?? track.getSettings();

			const videoBackgroundEffect = await dispatch(restoreVideoBackground());

			if (videoBackgroundEffect && videoBackgroundEffect?.type !== BackgroundType.NONE && !inputTrack) {
				track = await effectsService.applyEffect(track, videoBackgroundEffect);
			}

			// If we are taking the preview track we need to remove it from the media service
			if (isPreview) mediaService.previewWebcamTrack = null;

			// A camera that was lost (its track ended) is started with the new device; one that was turned off stays off.
			if (replace && !mediaService.mediaSenders['webcam'].running) {
				if (!getState().me.lostVideo) {
					logger.debug('updateWebcam() the camera was stopped during the switch, not starting it again');
					effectsService.stop(track.id);
					track.stop();
					dispatch(settingsActions.setSelectedVideoDevice(trackDeviceId));

					return;
				}
			}

			if (mediaService.mediaSenders['webcam'].running) {
				const oldTrackId = mediaService.mediaSenders['webcam'].track?.id;

				await mediaService.mediaSenders['webcam'].replaceTrack(track);
				effectsService.stop(oldTrackId);
				dispatch(meActions.setWebcamTrackId(mediaService.mediaSenders['webcam'].track?.id));
			} else if (config.simulcast) {
				const encodings = getEncodings(width, height);

				await mediaService.mediaSenders['webcam'].start({
					track,
					zeroRtpOnPause: true,
					encodings,
					codecOptions: { videoGoogleStartBitrate: 1000 },
					appData: { source: 'webcam' }
				});
			} else {
				await mediaService.mediaSenders['webcam'].start({
					track,
					zeroRtpOnPause: true,
					appData: { source: 'webcam' }
				});
			}

			// User may have chosen a different device than the one initially selected
			// so we need to update the selected device in the settings just in case
			dispatch(settingsActions.setSelectedVideoDevice(trackDeviceId));

			if (!mediaService.mediaSenders['webcam'].running) {
				logger.debug('updateWebcam() the camera was stopped while the new track was attached');

				return;
			}
		} else {
			await mediaService.mediaSenders['webcam'].track?.applyConstraints({
				...getVideoConstrains(resolution, aspectRatio),
				frameRate
			});

			await mediaService.mediaSenders['extravideo'].track?.applyConstraints({
				...getVideoConstrains(resolution, aspectRatio),
				frameRate
			});
		}

		dispatch(meActions.setWebcamTrackId(mediaService.mediaSenders['webcam'].track?.id));
		dispatch(meActions.setVideoMuted(false));
		if (getState().me.lostVideo) dispatch(meActions.setLostVideo(false));
		dispatch(meActions.setWebcamEnabled(true));
	} catch (error) {
		if (track && track !== mediaService.mediaSenders['webcam'].track) {
			effectsService.stop(track.id);
			track.stop();
			if (mediaService.previewWebcamTrack === track) mediaService.previewWebcamTrack = null;
		}

		if (replace && !mediaService.mediaSenders['webcam'].running) {
			// A reconnect or a moderator stopped the camera during the switch; they set its state.
			logger.debug('updateWebcam() the camera was stopped during the switch [error:%o]', error);
		} else {
			logger.error('updateWebcam() [error:%o]', error);
			showMediaErrorToast(dispatch, error, 'camera');

			if (!mediaService.mediaSenders['webcam'].running && getState().me.webcamEnabled) {
				dispatch(meActions.setWebcamEnabled(false));
				dispatch(meActions.setWebcamTrackId(undefined));
			}
		}
	} finally {
		dispatch(meActions.setVideoInProgress(false));
	}
};

export const stopWebcam = (): AppThunk<void> => (
	dispatch,
	_getState,
	{ mediaService, effectsService }
): void => {
	logger.debug('stopWebcam()');

	effectsService.stop(mediaService.mediaSenders['webcam'].track?.id);
	mediaService.mediaSenders['webcam'].stop();
	dispatch(meActions.setWebcamEnabled(false));
	dispatch(meActions.setWebcamTrackId(undefined));
	dispatch(meActions.setVideoMuted(true));
	dispatch(meActions.setLostVideo(false));
};

/**
 * This thunk action updates the screen sharing settings in the store,
 * starts/restarts the screen sharing track.
 *
 * @param settings
 * @returns {Promise<void>} Promise.
 */
export const updateScreenshareSettings = (
	settings: ScreenshareSettings = {}
): AppThunk<Promise<void>> => async (
	dispatch,
	getState
) => {
	logger.debug('updateScreenshareSettings()');

	const screenEnabled = getState().me.screenEnabled;

	dispatch(settingsActions.updateSettings(settings));

	if (screenEnabled) await dispatch(updateScreenSharing());
};

/**
 * This thunk action starts/restarts the main screen sharing track.
 * It will use the MediaService to create the Producer from it
 * which will send it to the server.
 *
 * @param options - Options.
 * @returns {Promise<void>} Promise.
 */
export const updateScreenSharing = (): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, config }
) => {
	logger.debug('updateScreenSharing()');

	if (!screenPermissionSelector(getState())) {
		logger.debug('updateScreenSharing() role is not allowed to share the screen, not producing');

		return;
	}

	dispatch(meActions.setScreenSharingInProgress(true));

	let audioTrack: MediaStreamTrack | null = null;
	let videoTrack: MediaStreamTrack | null = null;
	let stream: MediaStream | undefined;

	const start = !mediaService.mediaSenders['screen'].running;

	try {
		const canShareScreen = getState().me.canShareScreen;

		if (!canShareScreen) throw new Error('cannot produce screen share');

		const {
			screenSharingResolution,
			screenSharingFrameRate,
			autoGainControl,
			echoCancellation,
			noiseSuppression,
			sampleRate,
			channelCount,
			sampleSize,
			opusStereo,
			opusDtx,
			opusFec,
			opusPtime,
			opusMaxPlaybackRate
		} = getState().settings;

		if (start) {
			const SCREENSHARE_CONSTRAINTS = {
				video: {
					...getScreenshareVideoConstrains(screenSharingResolution),
					frameRate: screenSharingFrameRate,
				},
				audio: {
					sampleRate,
					channelCount,
					autoGainControl,
					echoCancellation,
					noiseSuppression,
					sampleSize
				},
				selfBrowserSurface: 'include'
			};

			stream = await navigator.mediaDevices.getDisplayMedia(SCREENSHARE_CONSTRAINTS);

			([ videoTrack ] = stream.getVideoTracks());

			if (!videoTrack) throw new Error('no screen track');

			const { width, height } = videoTrack.getSettings();

			if (config.simulcastSharing) {
				const encodings = getEncodings(width, height, false, true);

				await mediaService.mediaSenders['screen'].start({
					track: videoTrack,
					zeroRtpOnPause: true,
					encodings,
					codecOptions: {
						videoGoogleStartBitrate: 1000
					},
					appData: { source: 'screen' }
				});

			} else {
				await mediaService.mediaSenders['screen'].start({
					track: videoTrack,
					zeroRtpOnPause: true,
					codecOptions: {
						videoGoogleStartBitrate: 1000
					},
					appData: { source: 'screen' }
				});
			}

			if (!mediaService.mediaSenders['screen'].running) {
				logger.debug('updateScreenSharing() the screen share was stopped while it started');
				stream.getTracks().forEach((streamTrack) => streamTrack.stop());

				return;
			}

			mediaService.monitor?.setOutboundTrackContext(videoTrack.id, { contentType: 'screenshare' });

			dispatch(meActions.setScreenEnabled(true));

			([ audioTrack ] = stream.getAudioTracks());

			// Screen audio is a separate producer that the server gates on
			// SHARE_AUDIO, so drop the captured track when the role has only
			// SHARE_SCREEN.
			if (audioTrack && !audioPermissionSelector(getState())) {
				logger.debug('updateScreenSharing() role is not allowed to share audio, dropping the screen audio track');

				audioTrack.stop();
				audioTrack = null;
			}

			if (audioTrack) {
				await mediaService.mediaSenders['screenaudio'].start({
					track: audioTrack,
					zeroRtpOnPause: true,
					codecOptions: {
						opusStereo: opusStereo,
						opusFec: opusFec,
						opusDtx: opusDtx,
						opusMaxPlaybackRate: opusMaxPlaybackRate,
						opusPtime: opusPtime
					},
					appData: { source: 'screenaudio' }
				});
				mediaService.monitor?.setOutboundTrackContext(audioTrack.id, { contentType: 'screenshare' });

				if (mediaService.mediaSenders['screenaudio'].running) dispatch(meActions.setScreenAudioEnabled(true));
			}
		} else {
			// Only the video: Chrome rejects any applyConstraints on shared screen audio (OverconstrainedError).
			await mediaService.mediaSenders['screen'].track?.applyConstraints({
				...getScreenshareVideoConstrains(screenSharingResolution),
				frameRate: screenSharingFrameRate
			});
		}
	} catch (error) {
		logger.error('updateScreenSharing() [error:%o]', error);
		showMediaErrorToast(dispatch, error, 'screen');
	} finally {
		dispatch(meActions.setScreenSharingInProgress(false));
	}
};

export const stopScreenSharing = (): AppThunk<void> => (
	dispatch,
	_getState,
	{ mediaService }
) => {
	logger.debug('stopScreenSharing()');

	mediaService.mediaSenders['screen'].stop();
	mediaService.mediaSenders['screenaudio'].stop();
	dispatch(meActions.setScreenEnabled(false));
	dispatch(meActions.setScreenAudioEnabled(false));
};

/**
 * This thunk action starts and extra video track.
 * It will use the MediaService to create the Producer from it
 * which will send it to the server.
 *
 * @param options - Options.
 * @returns {Promise<void>} Promise.
 */
export const startExtraVideo = ({ newDeviceId }: UpdateDeviceOptions = {}): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, deviceService, config, effectsService }
) => {
	logger.debug('startExtraVideo [newDeviceId:%s]', newDeviceId);

	if (!extraVideoPermissionSelector(getState())) {
		logger.debug('startExtraVideo() role is not allowed to share extra video, not producing');

		return;
	}

	dispatch(meActions.setVideoInProgress(true));

	const start = !mediaService.mediaSenders['extravideo'].running;
	const replace = mediaService.mediaSenders['extravideo'].running && Boolean(newDeviceId);

	let track: MediaStreamTrack | null = null;

	try {
		const canSendWebcam = getState().me.canSendWebcam;

		if (!canSendWebcam) throw new Error('cannot produce video');

		const {
			aspectRatio,
			resolution,
			frameRate,
			applyEffectsToExtraVideo,
		} = getState().settings;

		const deviceId = deviceService.getDeviceId(newDeviceId, 'videoinput');

		if (!deviceId) logger.warn('no extravideo device');

		if (start || replace) {
			const videoConstraints = {
				deviceId: { exact: deviceId },
				...getVideoConstrains(resolution, aspectRatio),
				frameRate,
			};

			logger.debug('startExtraVideo() getUserMedia constraints %o', { video: videoConstraints });

			const stream = await navigator.mediaDevices.getUserMedia({
				video: videoConstraints
			});

			([ track ] = stream.getVideoTracks());

			if (!track) throw new Error('no webcam track');

			const { deviceId: gotDeviceId, width, height, frameRate: gotFrameRate, aspectRatio: gotAspectRatio, facingMode: gotFacingMode } = track.getSettings();

			logger.debug('startExtraVideo() getUserMedia actual track %o', { deviceId: gotDeviceId, width, height, frameRate: gotFrameRate, aspectRatio: gotAspectRatio, facingMode: gotFacingMode });

			const videoBackgroundEffect = await dispatch(restoreVideoBackground());

			if (
				applyEffectsToExtraVideo &&
				videoBackgroundEffect &&
				videoBackgroundEffect.type !== BackgroundType.NONE
			) {
				track = await effectsService.applyEffect(track, videoBackgroundEffect);
			}

			if (!track) throw new Error('no webcam track after effect');

			dispatch(meActions.setExtraVideoTrackId(track.id));

			if (mediaService.mediaSenders['extravideo'].running) {
				if (mediaService.mediaSenders['extravideo'].track)
					effectsService.stop(mediaService.mediaSenders['extravideo'].track.id);

				await mediaService.mediaSenders['extravideo'].replaceTrack(track);
			} else if (config.simulcast) {
				const encodings = getEncodings(width, height);

				await mediaService.mediaSenders['extravideo'].start({
					track,
					zeroRtpOnPause: true,
					encodings,
					codecOptions: { videoGoogleStartBitrate: 1000 },
					appData: { source: 'extravideo' }
				});
			} else {
				await mediaService.mediaSenders['extravideo'].start({
					track,
					zeroRtpOnPause: true,
					appData: { source: 'extravideo' }
				});
			}

			if (!mediaService.mediaSenders['extravideo'].running) {
				logger.debug('startExtraVideo() the extra video was stopped while it started');
				effectsService.stop(track.id);
				dispatch(meActions.setExtraVideoTrackId(undefined));

				return;
			}
		} else {
			await mediaService.mediaSenders['extravideo'].track?.applyConstraints({
				...getVideoConstrains(resolution, aspectRatio),
				frameRate
			});
		}

		dispatch(meActions.setExtraVideoEnabled(true));
	} catch (error) {
		logger.error('startExtraVideo() [error:%o]', error);
		showMediaErrorToast(dispatch, error, 'camera');
	} finally {
		dispatch(meActions.setVideoInProgress(false));
	}
};

export const stopExtraVideo = (): AppThunk<void> => (
	dispatch,
	_getState,
	{ mediaService, effectsService }
) => {
	logger.debug('stopExtraVideo()');

	effectsService.stop(mediaService.mediaSenders['extravideo'].track?.id);
	mediaService.mediaSenders['extravideo'].stop();
	dispatch(meActions.setExtraVideoEnabled(false));
	dispatch(meActions.setExtraVideoTrackId(undefined));
};

export const updateExtraVideoEffects = (enabled: boolean): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, effectsService }
) => {
	logger.debug('updateExtraVideoEffects() [enabled:%s]', enabled);

	dispatch(meActions.setVideoInProgress(true));

	const extraVideoEnabled = getState().me.extraVideoEnabled;

	let extraVideoDeviceId: string | undefined;

	try {
		if (extraVideoEnabled) {
			const senderTrack = mediaService.mediaSenders['extravideo'].track;

			if (senderTrack) {
				const inputTrack = effectsService.effectTracks.get(senderTrack.id)?.inputTrack;

				try {
					const trackSettings = (inputTrack ?? senderTrack).getSettings() as MediaTrackSettings;

					extraVideoDeviceId = trackSettings.deviceId;
				} catch (error) {
					logger.warn('updateExtraVideoEffects() could not read extra video deviceId', error);
				}
			}
		}

		dispatch(settingsActions.updateSettings({ applyEffectsToExtraVideo: enabled }));

		if (extraVideoEnabled) {
			dispatch(stopExtraVideo());

			if (extraVideoDeviceId) {
				await dispatch(startExtraVideo({ newDeviceId: extraVideoDeviceId }));
			} else {
				logger.warn('updateExtraVideoEffects() no extraVideoDeviceId, cannot restart extravideo');
			}
		}
	} finally {
		dispatch(meActions.setVideoInProgress(false));
	}
};

export const chooseVideoBackground = (
	videoBackgroundEffect: BackgroundConfig,
): AppThunk<void> => (dispatch): void => {
	dispatch(meActions.setVideoBackgroundEffect(videoBackgroundEffect));
	dispatch(settingsActions.setVideoBackground(videoBackgroundEffect.type));
};

let videoBackgroundImageLoading: Promise<string | null> | undefined;

/**
 * Brings back the video background chosen before the page was loaded, unless there is one already.
 * An image that is no longer stored becomes blur, so that the room is not shown.
 *
 * @returns {Promise<BackgroundConfig | null>} The video background in use.
 */
export const restoreVideoBackground = (
): AppThunk<Promise<BackgroundConfig | null>> => async (dispatch, getState, { clientImageService }) => {
	if (getState().me.videoBackgroundEffect) return getState().me.videoBackgroundEffect;

	const type = getState().settings.videoBackground ?? BackgroundType.NONE;

	logger.debug('restoreVideoBackground() [type:%s]', type);

	if (type !== BackgroundType.IMAGE) {
		dispatch(meActions.setVideoBackgroundEffect({ type }));

		return getState().me.videoBackgroundEffect;
	}

	// Loading it a second time would revoke the address the first caller got.
	videoBackgroundImageLoading ??= clientImageService.loadEarmarkedImage(ImageKeys.VIDEO_BACKGROUND)
		.catch((error) => {
			logger.warn('restoreVideoBackground() could not load the image [error:%o]', error);

			return null;
		})
		.finally(() => { videoBackgroundImageLoading = undefined; });

	const url = await videoBackgroundImageLoading;

	if (!getState().me.videoBackgroundEffect)
		dispatch(meActions.setVideoBackgroundEffect(url ? { type, url } : { type: BackgroundType.BLUR }));

	return getState().me.videoBackgroundEffect;
};

/**
 * Set user's video background from persistent storage into memory.
 */
export const setVideoBackground = (
	imageName: string,
): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ clientImageService }
) => {
	await clientImageService.setEarmarkedImage(imageName, ImageKeys.VIDEO_BACKGROUND);
	const imageUrl: string | null = await clientImageService.getEarmarkedImage(ImageKeys.VIDEO_BACKGROUND);

	dispatch(chooseVideoBackground(imageUrl ? { type: BackgroundType.IMAGE, url: imageUrl } : { type: BackgroundType.NONE }));

	// Awaited: the dialog closes when the camera has been restarted with the image.
	await dispatch(updateVideoSettings());
};

// A second press while the first is still being carried out would start a second restart of the camera.
let videoBackgroundModeInProgress = false;

/**
 * Switches the video background between off, blur and the chosen image.
 * Choosing image brings back the image that was chosen last. The dialog for choosing one opens
 * when there is none yet, and when image is chosen while it is already on.
 */
export const setVideoBackgroundMode = (
	mode: BackgroundType,
): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ clientImageService }
) => {
	const currentMode = getState().me.videoBackgroundEffect?.type ?? BackgroundType.NONE;

	logger.debug('setVideoBackgroundMode() [mode:%s, currentMode:%s]', mode, currentMode);

	if (videoBackgroundModeInProgress) return;

	videoBackgroundModeInProgress = true;

	try {
		if (mode === BackgroundType.IMAGE) {
			if (currentMode === BackgroundType.IMAGE) {
				dispatch(uiActions.setUi({ videoBackgroundDialogOpen: true }));

				return;
			}

			// Read from storage, not from memory: the image may have been removed since it was chosen.
			const url = await clientImageService.loadEarmarkedImage(ImageKeys.VIDEO_BACKGROUND);

			if (!url) {
				dispatch(uiActions.setUi({ videoBackgroundDialogOpen: true }));

				return;
			}

			dispatch(chooseVideoBackground({ type: BackgroundType.IMAGE, url }));
		} else {
			if (mode === currentMode) return;

			dispatch(chooseVideoBackground({ type: mode }));
		}

		await dispatch(updateVideoSettings());
	} finally {
		videoBackgroundModeInProgress = false;
	}
};
