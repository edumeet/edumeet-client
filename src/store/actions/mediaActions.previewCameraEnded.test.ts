import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, noiseThreshold: -60, resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({}));

import { configureStore } from '@reduxjs/toolkit';
import meSlice, { meActions } from '../slices/meSlice';
import settingsSlice, { settingsActions } from '../slices/settingsSlice';
import permissionsSlice, { permissionsActions } from '../slices/permissionsSlice';
import notificationsSlice from '../slices/notificationsSlice';
import roomSlice, { roomActions } from '../slices/roomSlice';
import { permissions } from '../../utils/roles';
import { BackgroundType } from '../../utils/types';
import { stopPreviewWebcam, updateMic, updatePreviewWebcam, updateWebcam } from './mediaActions';

type FakeTrack = EventTarget & {
	id: string;
	readyState: 'live' | 'ended';
	stop: ReturnType<typeof vi.fn>;
	getSettings: () => { deviceId: string; width: number; height: number };
};

let trackCount = 0;

const fakeTrack = (deviceId: string): FakeTrack => Object.assign(new EventTarget(), {
	id: `${deviceId}-${++trackCount}`,
	readyState: 'live' as const,
	stop: vi.fn(),
	getSettings: () => ({ deviceId, width: 640, height: 360 }),
});

const end = (track: FakeTrack): void => {
	track.readyState = 'ended';
	track.dispatchEvent(new Event('ended'));
};

const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as 'visible' | 'hidden' });

const setVisibility = (visibilityState: 'visible' | 'hidden'): void => {
	page.visibilityState = visibilityState;
	page.dispatchEvent(new Event('visibilitychange'));
};

const fakeSender = () => {
	const sender = {
		running: false,
		track: null as FakeTrack | null,
		volumeWatcher: { setThreshold: vi.fn() },
		start: vi.fn(async ({ track }: { track: FakeTrack }) => {
			sender.running = true;
			sender.track = track;
		}),
	};

	return sender;
};

const setup = () => {
	const micSender = fakeSender();
	const webcamSender = fakeSender();
	const mediaService = {
		previewMicTrack: null as FakeTrack | null,
		previewWebcamTrack: null as FakeTrack | null,
		previewMicRequest: 0,
		previewWebcamRequest: 0,
		mediaSenders: { mic: micSender, webcam: webcamSender, extravideo: {} },
	};
	const deviceService = { updateMediaDevices: vi.fn(async () => undefined), getDeviceId: (deviceId?: string) => deviceId ?? 'front' };
	const effectsService = { effectTracks: new Map<string, { inputTrack: FakeTrack }>(), stop: vi.fn(), applyEffect: vi.fn() };
	const store = configureStore({
		reducer: {
			me: meSlice.reducer,
			settings: settingsSlice.reducer,
			permissions: permissionsSlice.reducer,
			notifications: notificationsSlice.reducer,
			room: roomSlice.reducer,
		},
		middleware: (getDefaultMiddleware) => getDefaultMiddleware({
			thunk: { extraArgument: { mediaService, deviceService, effectsService, config: {} } },
			serializableCheck: false,
			immutableCheck: false,
		}),
	});
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<void>;

	store.dispatch(permissionsActions.setPermissions([ permissions.SHARE_AUDIO, permissions.SHARE_VIDEO ]));
	store.dispatch(settingsActions.setSelectedVideoDevice('front'));
	store.dispatch(meActions.setVideoMuted(false));

	return { mediaService, effectsService, micSender, webcamSender, store, dispatch };
};

type Constraints = { video?: { deviceId?: { exact: string } } };

describe('a preview camera that ends', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		vi.useFakeTimers({ toFake: [ 'Date' ] });
		vi.setSystemTime(new Date('2026-12-18T12:00:00Z'));
		getUserMedia.mockImplementation(async (constraints: Constraints) => {
			const track = fakeTrack(constraints.video?.deviceId?.exact ?? 'microphone');

			return { getAudioTracks: () => [ track ], getVideoTracks: () => [ track ] };
		});
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('document', page);
		page.visibilityState = 'visible';
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
		getUserMedia.mockReset();
	});

	const startPreview = async ({ dispatch, mediaService }: ReturnType<typeof setup>, newDeviceId?: string) => {
		await dispatch(updatePreviewWebcam({ newDeviceId }));

		return mediaService.previewWebcamTrack as FakeTrack;
	};

	const restarted = async ({ mediaService, store }: ReturnType<typeof setup>, old: FakeTrack) => {
		await vi.waitFor(() => {
			expect(store.getState().me.previewWebcamTrackId).toBeDefined();
			expect(store.getState().me.previewWebcamTrackId).not.toBe(old.id);
			expect(store.getState().me.videoInProgress).toBe(false);
		});

		const preview = mediaService.previewWebcamTrack as FakeTrack;

		expect(preview.id).toBe(store.getState().me.previewWebcamTrackId);

		return preview;
	};

	it('starts again on the same camera when the page is shown after the camera ended in the background', async () => {
		const context = setup();
		const { mediaService, store } = context;
		const first = await startPreview(context, 'back');

		setVisibility('hidden');
		end(first);

		expect(getUserMedia).toHaveBeenCalledTimes(1);

		vi.setSystemTime(new Date('2026-12-18T12:05:00Z'));
		setVisibility('visible');

		const second = await restarted(context, first);

		expect(getUserMedia.mock.calls[1][0].video.deviceId.exact).toBe('back');
		expect(first.stop).toHaveBeenCalled();
		expect(store.getState().me.videoMuted).toBe(false);
		expect(store.getState().notifications).toHaveLength(0);

		setVisibility('hidden');
		end(second);
		setVisibility('visible');

		expect(await restarted(context, second)).not.toBe(second);
		expect(getUserMedia).toHaveBeenCalledTimes(3);
		expect(mediaService.previewWebcamTrack?.readyState).toBe('live');
	});

	it('starts again when the camera ends just after the page is shown', async () => {
		const context = setup();
		const { mediaService } = context;
		const first = await startPreview(context);

		setVisibility('hidden');
		vi.setSystemTime(new Date('2026-12-18T12:05:00Z'));
		setVisibility('visible');
		vi.setSystemTime(new Date('2026-12-18T12:05:01Z'));
		end(first);

		await restarted(context, first);

		expect(getUserMedia).toHaveBeenCalledTimes(2);
		expect(mediaService.previewWebcamTrack).not.toBe(first);
	});

	it('is stopped, not started again, when the camera ends as the meeting starts', async () => {
		const context = setup();
		const { mediaService, store } = context;
		const first = await startPreview(context);

		setVisibility('hidden');
		vi.setSystemTime(new Date('2026-12-18T12:05:00Z'));
		setVisibility('visible');
		store.dispatch(roomActions.setState('joined'));
		vi.setSystemTime(new Date('2026-12-18T12:05:01Z'));
		end(first);

		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(mediaService.previewWebcamTrack).toBeNull();
		expect(store.getState().me.previewWebcamTrackId).toBeUndefined();
		expect(store.getState().me.videoMuted).toBe(false);
	});

	it('is switched off, not frozen, when the camera ends while the page is shown', async () => {
		const context = setup();
		const { mediaService, store } = context;
		const first = await startPreview(context);

		vi.setSystemTime(new Date('2026-12-18T12:10:00Z'));
		end(first);

		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(mediaService.previewWebcamTrack).toBeNull();
		expect(store.getState().me.previewWebcamTrackId).toBeUndefined();
		expect(store.getState().me.videoMuted).toBe(true);
	});

	it('does not mute the camera of a call when a settings preview ends', async () => {
		const context = setup();
		const { mediaService, store } = context;

		store.dispatch(roomActions.setState('joined'));

		const first = await startPreview(context);

		vi.setSystemTime(new Date('2026-12-18T12:10:00Z'));
		end(first);

		expect(mediaService.previewWebcamTrack).toBeNull();
		expect(store.getState().me.videoMuted).toBe(false);
	});

	it('is not started again when it was stopped while the page was in the background', async () => {
		const context = setup();
		const { mediaService, dispatch } = context;
		const first = await startPreview(context);

		setVisibility('hidden');
		end(first);
		await dispatch(stopPreviewWebcam());
		setVisibility('visible');

		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(mediaService.previewWebcamTrack).toBeNull();
	});

	it('starts again when the camera under a background effect ended in the background', async () => {
		const context = setup();
		const { effectsService, store } = context;

		store.dispatch(meActions.setVideoBackgroundEffect({ type: BackgroundType.BLUR }));
		effectsService.applyEffect.mockImplementation(async () => fakeTrack('blur'));

		const blurred = await startPreview(context);
		const camera = effectsService.applyEffect.mock.calls[0][0] as FakeTrack;

		setVisibility('hidden');
		end(camera);
		setVisibility('visible');

		expect(await restarted(context, blurred)).not.toBe(blurred);
		expect(getUserMedia).toHaveBeenCalledTimes(2);
		expect(effectsService.applyEffect).toHaveBeenCalledTimes(2);
		expect(effectsService.stop).toHaveBeenCalledWith(blurred.id);
	});

	it('leaves a newer preview alone when an older camera ends', async () => {
		const context = setup();
		const { mediaService } = context;
		const first = await startPreview(context);
		const second = await startPreview(context, 'back');

		vi.setSystemTime(new Date('2026-12-18T12:10:00Z'));
		end(first);

		expect(getUserMedia).toHaveBeenCalledTimes(2);
		expect(mediaService.previewWebcamTrack).toBe(second);
	});
});

describe('joining with a preview that has ended', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		getUserMedia.mockImplementation(async (constraints: Constraints) => {
			const track = fakeTrack(constraints.video?.deviceId?.exact ?? 'microphone');

			return { getAudioTracks: () => [ track ], getVideoTracks: () => [ track ] };
		});
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('document', page);
		page.visibilityState = 'visible';
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		getUserMedia.mockReset();
	});

	it('opens the camera again instead of sending the ended preview', async () => {
		const { mediaService, webcamSender, store, dispatch } = setup();
		const preview = fakeTrack('front');

		preview.readyState = 'ended';
		mediaService.previewWebcamTrack = preview;
		store.dispatch(meActions.setPreviewWebcamTrackId(preview.id));

		await dispatch(updateWebcam());

		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(webcamSender.track).not.toBe(preview);
		expect(webcamSender.track?.readyState).toBe('live');
		expect(preview.stop).toHaveBeenCalled();
		expect(mediaService.previewWebcamTrack).toBeNull();
		expect(store.getState().me.previewWebcamTrackId).toBeUndefined();
		expect(store.getState().me.webcamEnabled).toBe(true);
		expect(store.getState().notifications).toHaveLength(0);
	});

	it('opens the camera again when the preview has an effect over an ended camera', async () => {
		const { mediaService, effectsService, webcamSender, store, dispatch } = setup();
		const camera = fakeTrack('front');
		const blurred = fakeTrack('blur');
		const blurredAgain = fakeTrack('blur');

		camera.readyState = 'ended';
		effectsService.effectTracks.set(blurred.id, { inputTrack: camera });
		effectsService.applyEffect.mockResolvedValueOnce(blurredAgain);
		mediaService.previewWebcamTrack = blurred;
		store.dispatch(meActions.setPreviewWebcamTrackId(blurred.id));
		store.dispatch(meActions.setVideoBackgroundEffect({ type: BackgroundType.BLUR }));

		await dispatch(updateWebcam());

		expect(effectsService.stop).toHaveBeenCalledWith(blurred.id);
		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(effectsService.applyEffect).toHaveBeenCalledTimes(1);
		expect(effectsService.applyEffect.mock.calls[0][0]).not.toBe(camera);
		expect(webcamSender.track).toBe(blurredAgain);
	});

	it('still sends a preview camera that is live', async () => {
		const { mediaService, webcamSender, store, dispatch } = setup();
		const preview = fakeTrack('front');

		mediaService.previewWebcamTrack = preview;
		store.dispatch(meActions.setPreviewWebcamTrackId(preview.id));

		await dispatch(updateWebcam());

		expect(getUserMedia).not.toHaveBeenCalled();
		expect(webcamSender.track).toBe(preview);
	});

	it('opens the microphone again instead of sending the ended preview', async () => {
		const { mediaService, micSender, store, dispatch } = setup();
		const preview = fakeTrack('headset');

		preview.readyState = 'ended';
		mediaService.previewMicTrack = preview;
		store.dispatch(meActions.setPreviewMicTrackId(preview.id));

		await dispatch(updateMic());

		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(micSender.track).not.toBe(preview);
		expect(mediaService.previewMicTrack).toBeNull();
		expect(store.getState().me.previewMicTrackId).toBeUndefined();
		expect(store.getState().notifications).toHaveLength(0);
	});
});

describe('a preview camera that cannot be opened', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		getUserMedia.mockImplementation(async (constraints: Constraints) => {
			const track = fakeTrack(constraints.video?.deviceId?.exact ?? 'front');

			return { getVideoTracks: () => [ track ] };
		});
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('document', page);
		page.visibilityState = 'visible';
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		getUserMedia.mockReset();
	});

	it('sets the camera to off on the join screen, so Join does not try it', async () => {
		const { store, dispatch } = setup();

		getUserMedia.mockRejectedValueOnce(new DOMException('busy', 'NotReadableError'));
		await dispatch(updatePreviewWebcam());

		expect(store.getState().me.previewWebcamTrackId).toBeUndefined();
		expect(store.getState().me.videoMuted).toBe(true);
	});

	it('does not change the camera of a meeting', async () => {
		const { store, dispatch } = setup();

		store.dispatch(roomActions.setState('joined'));
		getUserMedia.mockRejectedValueOnce(new DOMException('busy', 'NotReadableError'));
		await dispatch(updatePreviewWebcam());

		expect(store.getState().me.videoMuted).toBe(false);
	});

	it('does not set the camera to off when a newer preview was asked for in the meantime', async () => {
		const { store, dispatch } = setup();
		let fail = (): void => undefined;

		getUserMedia.mockImplementationOnce(() => new Promise((_resolve, reject) => {
			fail = () => reject(new DOMException('busy', 'NotReadableError'));
		}));

		const first = dispatch(updatePreviewWebcam());

		await vi.waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(1));
		await dispatch(updatePreviewWebcam({ newDeviceId: 'back' }));
		fail();
		await first;

		expect(store.getState().me.previewWebcamTrackId).toBeDefined();
		expect(store.getState().me.videoMuted).toBe(false);
	});
});
