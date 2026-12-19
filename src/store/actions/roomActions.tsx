import { lobbyPeersActions } from '../slices/lobbyPeersSlice';
import { meActions } from '../slices/meSlice';
import { peersActions } from '../slices/peersSlice';
import { permissionsActions } from '../slices/permissionsSlice';
import { roomActions } from '../slices/roomSlice';
import { botJobsActions } from '../slices/botJobsSlice';
import { drawingActions } from '../slices/drawingSlice';
import { signalingActions } from '../slices/signalingSlice';
import { AppThunk, fileService } from '../store';
import { startExtraVideo, stopPreviewMic, stopPreviewWebcam, updateMic, updateWebcam } from './mediaActions';
import { initialRoomSession, roomSessionsActions } from '../slices/roomSessionsSlice';
import { consumersActions } from '../slices/consumersSlice';
import { getSignalingUrl } from '../../utils/signalingHelpers';
import { Logger } from '../../utils/Logger';
import { stopListeners } from './startActions';
import { stopRecording } from './recordingActions';
import { notificationsActions } from '../slices/notificationsSlice';
import { largeRoomMediaOffLabel } from '../../components/translated/translatedComponents';
import edumeetConfig from '../../utils/edumeetConfig';

const logger = new Logger('RoomActions');

export const connect = (roomId: string): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
): Promise<void> => {
	logger.debug('connect()');

	dispatch(roomActions.updateRoom({ joinInProgress: true, roomId }));

	try {
		const state = getState();
		const peerId = state.me.id;
		const reconnectKey = state.me.reconnectKey;
		const token = state.permissions.token;
		const meetingToken = state.me.meetingToken;
		const encodedRoomId = encodeURIComponent(roomId);

		const url = getSignalingUrl(peerId, encodedRoomId, state.room.headless, state.me.botType, state.me.botSession, state.me.botId);

		dispatch(signalingActions.setUrl(url));
		dispatch(signalingActions.setAuth({ reconnectKey, token, meetingToken }));
		dispatch(signalingActions.connect());
	} catch (error) {
		logger.error('connect() [error:"%o"]', error);
	} finally {
		dispatch(roomActions.updateRoom({ joinInProgress: false }));
	}
};

// This action is triggered when the server sends "roomReady" to us.
// This means that we start our joining process which is:
// 1. Create our Mediasoup transports
// 2. Discover our capabilities
// 3. Signal the server that we are ready
// 4. Update the state
const enterRoom = (fromPrecall: boolean): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ signalingService, mediaService /* , performanceMonitor */ }
): Promise<void> => {
	logger.debug('joinRoom()');

	dispatch(meActions.setLocalCapabilities(mediaService.localCapabilities));

	const displayName = getState().settings.displayName;
	const { sessionId, picture } = getState().me;

	const {
		peers,
		tracker,
		maxFileSize,
		chatHistory,
		fileHistory,
		countdownTimer,
		drawing,
		breakoutRooms,
		locked,
		lobbyPeers,
		sessionId: joinedSessionId,
		botProviders,
		botJobs,
		timeLimit,
	} = await signalingService.sendRequest('join', {
		displayName,
		picture,
	});

	dispatch(roomActions.setEntered(true));

	const limited = Number.isFinite(timeLimit?.remaining);

	dispatch(roomActions.updateRoom({
		timeLimitMinutes: limited ? timeLimit.minutes : undefined,
		timeLimitEndsAt: limited ? Date.now() + timeLimit.remaining : undefined
	}));

	fileService.tracker = tracker;
	if (maxFileSize)
		fileService.maxFileSize = maxFileSize;
	// Removes what closed tabs left when the page first joins, not only when someone shares a file.
	if (tracker)
		void fileService.prepareStorage();

	// this does nothing
	// fileService.iceServers = mediaService.iceServers;

	dispatch(permissionsActions.setLocked(Boolean(locked)));
	dispatch(roomSessionsActions.addRoomSessions(breakoutRooms));
	// A bot sent to a breakout room is placed there by the server at join.
	if (typeof joinedSessionId === 'string' && joinedSessionId !== sessionId) dispatch(meActions.setSessionId(joinedSessionId));
	dispatch(peersActions.addPeers(peers));
	dispatch(botJobsActions.setProviders(botProviders ?? []));
	dispatch(botJobsActions.setJobs(botJobs ?? []));
	dispatch(lobbyPeersActions.setPeers(lobbyPeers ?? []));
	dispatch(roomSessionsActions.addMessages({ sessionId, messages: chatHistory }));
	dispatch(roomSessionsActions.addFiles({ sessionId, files: fileHistory }));
	dispatch(roomActions.joinCountdownTimer(countdownTimer));

	dispatch(countdownTimer.isStarted ?
		roomActions.startCountdownTimer() :
		roomActions.stopCountdownTimer()
	);

	dispatch(drawing.isEnabled ?
		drawingActions.enableDrawing() :
		drawingActions.disableDrawing()
	);

	dispatch(drawingActions.setDrawingBgColor(drawing.bgColor));
	dispatch(drawingActions.InitiateCanvas(drawing.canvasState));

	// On long-disconnect reconnect, producerClosed may have fired before joinRoom runs,
	// setting audioMuted/videoMuted=true and lostAudio/lostVideo=true. Clear the lost
	// flags and restart media regardless of muted state (mirrors peerReconnected logic).
	const lostAudio = getState().me.lostAudio;
	const lostVideo = getState().me.lostVideo;

	if (lostAudio) dispatch(meActions.setLostAudio(false));
	if (lostVideo) dispatch(meActions.setLostVideo(false));

	// Only a first join: someone back after a long disconnect keeps the media they had.
	const participants = peers.filter((peer: { headless?: boolean }) => !peer.headless).length;
	const largeRoom = fromPrecall && edumeetConfig.largeRoomThreshold >= 0 && participants >= edumeetConfig.largeRoomThreshold;
	const { audioMuted, videoMuted, micEnabled } = getState().me;

	if (largeRoom && (!audioMuted || !videoMuted)) {
		dispatch(meActions.setAudioMuted(true));
		dispatch(meActions.setVideoMuted(true));
		dispatch(notificationsActions.enqueueNotification({
			message: largeRoomMediaOffLabel(),
			options: { variant: 'info' }
		}));
	}

	const startingMedia: Promise<void>[] = [];

	// Muted and off look alike in audioMuted; a microphone that was on, muted or not, comes back as it was.
	if (lostAudio || micEnabled || (!audioMuted && !largeRoom)) {
		startingMedia.push(dispatch(updateMic({ startMuted: !lostAudio && micEnabled && audioMuted })));
	}
	if (lostVideo || (!videoMuted && !largeRoom)) startingMedia.push(dispatch(updateWebcam()));
	if (getState().me.extraVideoEnabled) dispatch(startExtraVideo());

	await Promise.all(startingMedia);
};

export const joinRoom = ({ fromPrecall = false }: { fromPrecall?: boolean } = {}): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ mediaService }
): Promise<void> => {
	const { previewMicRequest, previewWebcamRequest } = mediaService;

	try {
		await dispatch(enterRoom(fromPrecall));
	} finally {
		if (fromPrecall) {
			if (mediaService.previewMicRequest === previewMicRequest) await dispatch(stopPreviewMic());
			if (mediaService.previewWebcamRequest === previewWebcamRequest) await dispatch(stopPreviewWebcam());
		}
	}
};

export const leaveRoom = (): AppThunk<Promise<void>> => async (
	dispatch,
	getState
): Promise<void> => {
	logger.debug('leaveRoom()');

	dispatch(roomActions.setLeaveReason('left'));

	if (getState().room.recording)
		dispatch(stopRecording());

	dispatch(stopListeners());
	dispatch(signalingActions.disconnect());
};

// The page is going away, also on a reload, which the browser asks to confirm: the room server
// is told now, as with the leave button, instead of keeping the participant for a reconnect that
// will not come. Only the connection is closed: the state 'left' would make the page reload.
export const leaveOnPageHide = (): AppThunk<void> => (
	_dispatch,
	_getState,
	{ signalingService }
): void => {
	logger.debug('leaveOnPageHide()');

	signalingService.disconnect();
};

export const reconnectRoom = (): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ mediaService, effectsService }
): Promise<void> => {
	logger.debug('reconnectRoom()');

	// 1. Clear stale peer/media state, room sessions are cleared atomically in peerReconnected
	//    (short disconnect) or in roomReady (long disconnect, see roomMiddleware).
	dispatch(peersActions.removeAllPeers());
	dispatch(consumersActions.removeAllConsumers());
	dispatch(lobbyPeersActions.removeAllPeers());

	// 2. Stop all active senders so they restart cleanly after rejoin.
	//    local=true (default) suppresses mediaClosed, avoids setting audioMuted/videoMuted here.
	//    A blur or background effect keeps its input camera open until the effect is stopped.
	effectsService.stop(mediaService.mediaSenders['webcam'].track?.id);
	effectsService.stop(mediaService.mediaSenders['extravideo'].track?.id);

	for (const sender of Object.values(mediaService.mediaSenders)) {
		sender.stop();
	}

	// Screen sharing cannot be auto-restarted (requires user gesture via getDisplayMedia).
	// Clear the enabled flags so the UI reflects the actual stopped state.
	if (getState().me.screenEnabled) dispatch(meActions.setScreenEnabled(false));
	if (getState().me.screenAudioEnabled) dispatch(meActions.setScreenAudioEnabled(false));

	// 3. Close stale transports.
	mediaService.close();

	// 4. Reset media state; server will send mediaConfiguration via assignRouter.
	mediaService.reset();
};

export const createBreakoutRoom = (name: string): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ signalingService }
): Promise<void> => {
	logger.debug('createBreakoutRoom()');

	dispatch(roomActions.updateRoom({ updateBreakoutInProgress: true }));

	try {
		const { sessionId, creationTimestamp } = await signalingService.sendRequest('createBreakoutRoom', { name });

		dispatch(roomSessionsActions.addRoomSession({ sessionId, name, creationTimestamp, ...initialRoomSession }));
	} catch (error) {
		logger.error('createBreakoutRoom() [error:%o]', error);
	} finally {
		dispatch(roomActions.updateRoom({ updateBreakoutInProgress: false }));
	}
};

export const ejectBreakoutRoom = (sessionId: string): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ signalingService }
): Promise<void> => {
	logger.debug('ejectBreakoutRoom()');

	dispatch(roomActions.updateRoom({ updateBreakoutInProgress: true }));

	try {
		await signalingService.sendRequest('ejectBreakoutRoom', { roomSessionId: sessionId });
	} catch (error) {
		logger.error('ejectBreakoutRoom() [error:%o]', error);
	} finally {
		dispatch(roomActions.updateRoom({ updateBreakoutInProgress: false }));
	}
};

export const removeBreakoutRoom = (sessionId: string): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ signalingService }
): Promise<void> => {
	logger.debug('removeBreakoutRoom()');

	dispatch(roomActions.updateRoom({ updateBreakoutInProgress: true }));

	try {
		await signalingService.sendRequest('removeBreakoutRoom', { roomSessionId: sessionId });

		dispatch(roomSessionsActions.removeRoomSession(sessionId));
	} catch (error) {
		logger.error('removeBreakoutRoom() [error:%o]', error);
	} finally {
		dispatch(roomActions.updateRoom({ updateBreakoutInProgress: false }));
	}
};

export const joinBreakoutRoom = (sessionId: string): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ signalingService }
): Promise<void> => {
	logger.debug('joinBreakoutRoom()');

	dispatch(roomActions.updateRoom({ transitBreakoutRoomInProgress: true }));

	try {
		const audioMuted = getState().me.audioMuted;
		const videoMuted = getState().me.videoMuted;

		logger.debug('joinBreakoutRoom:', audioMuted, videoMuted);

		const {
			chatHistory,
			fileHistory,
		} = await signalingService.sendRequest('joinBreakoutRoom', { roomSessionId: sessionId });

		dispatch(meActions.setSessionId(sessionId));
		dispatch(roomSessionsActions.addMessages({ sessionId, messages: chatHistory }));
		dispatch(roomSessionsActions.addFiles({ sessionId, files: fileHistory }));

		if (!audioMuted) dispatch(updateMic());
		if (!videoMuted) dispatch(updateWebcam());
	} catch (error) {
		logger.error('joinBreakoutRoom() [error:%o]', error);
	} finally {
		dispatch(roomActions.updateRoom({ transitBreakoutRoomInProgress: false }));
	}
};

export const leaveBreakoutRoom = (): AppThunk<Promise<void>> => async (
	dispatch,
	getState,
	{ signalingService }
): Promise<void> => {
	logger.debug('leaveBreakoutRoom()');

	dispatch(roomActions.updateRoom({ transitBreakoutRoomInProgress: true }));

	try {
		const audioMuted = getState().me.audioMuted;
		const videoMuted = getState().me.videoMuted;

		const {
			sessionId,
			chatHistory,
			fileHistory
		} = await signalingService.sendRequest('leaveBreakoutRoom');

		dispatch(meActions.setSessionId(sessionId));

		if (chatHistory)
			dispatch(roomSessionsActions.addMessages({ sessionId, messages: chatHistory }));

		if (fileHistory)
			dispatch(roomSessionsActions.addFiles({ sessionId, files: fileHistory }));

		if (!audioMuted) dispatch(updateMic());
		if (!videoMuted) dispatch(updateWebcam());
	} catch (error) {
		logger.error('leaveBreakoutRoom() [error:%o]', error);
	} finally {
		dispatch(roomActions.updateRoom({ transitBreakoutRoomInProgress: false }));
	}
};

export const moveToBreakoutRoom = (peerId: string, sessionId: string): AppThunk<Promise<void>> => async (
	dispatch,
	_getState,
	{ signalingService }
): Promise<void> => {
	logger.debug('moveToBreakoutRoom()');

	dispatch(roomActions.updateRoom({ transitBreakoutRoomInProgress: true }));

	try {
		await signalingService.sendRequest('moveToBreakoutRoom', { roomSessionId: sessionId, roomPeerId: peerId });
	} catch (error) {
		logger.error('moveToBreakoutRoom() [error:%o]', error);
	} finally {
		dispatch(roomActions.updateRoom({ transitBreakoutRoomInProgress: false }));
	}
};

export const closeMeeting = (): AppThunk<void> => (
	_dispatch,
	_getState,
	{ signalingService }
) => {
	logger.debug('closeMeeting()');

	signalingService.notify('moderator:closeMeeting');
};
