import { asBotRejection } from '../../utils/headless';
import { Middleware } from '@reduxjs/toolkit';
import { roomActions } from '../slices/roomSlice';
import { botJobsActions } from '../slices/botJobsSlice';
import { botRetryPlan } from '../../utils/botJobs';
import { signalingActions } from '../slices/signalingSlice';
import { AppDispatch, MiddlewareOptions, RootState } from '../store';
import { joinRoom, leaveRoom } from '../actions/roomActions';
import { meetingTokenRejected } from '../actions/meetingTokenActions';
import { attendanceKept } from '../actions/attendanceActions';
import { setDisplayName, setPicture } from '../actions/meActions';
import { startExtraVideo, updateMic, updateWebcam } from '../actions/mediaActions';
import { permissionsActions } from '../slices/permissionsSlice';
import { meActions } from '../slices/meSlice';
import { initialRoomSession, roomSessionsActions } from '../slices/roomSessionsSlice';
import { settingsActions } from '../slices/settingsSlice';
import { peersActions } from '../slices/peersSlice';
import { lobbyPeersActions } from '../slices/lobbyPeersSlice';
import { signedInPeersActions } from '../slices/signedInPeersSlice';
import { drawingActions } from '../slices/drawingSlice';
import { notificationsActions } from '../slices/notificationsSlice';
import { isInsertableStreamsSupported } from '../selectors';
import { botJobBusyLabel, botJobFailedLabel, meetingTimeLimitReachedLabel, roomE2eeUnsupportedLabel } from '../../components/translated/translatedComponents';
import { Logger } from '../../utils/Logger';
import { safeImageUrl } from '../../utils/imageUrl';

// Survives the full page reload that setState('left') triggers (App.tsx) — read + shown on landing.
export const JOIN_ERROR_KEY = 'edumeet.joinError';

const logger = new Logger('RoomMiddleware');

const createRoomMiddleware = ({
	signalingService,
	mediaService,
}: MiddlewareOptions): Middleware => {
	logger.debug('createRoomMiddleware()');

	let botFirstRefusedAt: number | undefined;

	const middleware: Middleware = ({
		dispatch, getState
	}: {
		dispatch: AppDispatch,
		getState: () => RootState
	}) => (next) => (action) => {
		if (signalingActions.disconnect.match(action)) {
			dispatch(roomActions.setState('left'));
		}

		if (signalingActions.connect.match(action)) {
			// Capability gate: a room that mandates E2EE can't admit a browser with no
			// RTCRtpScriptTransform. Refuse early (works both at lobby AND on admission) and bounce to
			// the Join page with a clear reason carried across the reload, so a lobby-held user isn't
			// left waiting only to be rejected after admission.
			const refuseIfE2eeUnsupported = (endToEndEncryption?: boolean): boolean => {
				if (!endToEndEncryption || isInsertableStreamsSupported()) return false;

				logger.warn('room requires E2EE but this browser has no RTCRtpScriptTransform — refusing');
				try {
					sessionStorage.setItem(JOIN_ERROR_KEY, roomE2eeUnsupportedLabel());
				} catch { /* sessionStorage may be unavailable (private mode) — still leave */ }
				dispatch(notificationsActions.enqueueNotification({
					message: roomE2eeUnsupportedLabel(),
					options: { variant: 'error', persist: true }
				}));
				dispatch(roomActions.setLeaveReason('e2eeUnsupported'));
				dispatch(roomActions.setState('left'));

				return true;
			};

			signalingService.on('notification', (notification) => {
				try {
					switch (notification.method) {
						case 'roomReady': {
							botFirstRefusedAt = undefined;

							const {
								sessionId,
								creationTimestamp,
								maxActiveVideos,
								breakoutsEnabled,
								chatEnabled,
								filesharingEnabled,
								raiseHandEnabled,
								reactionsEnabled,
								localRecordingEnabled,
								endToEndEncryption,
								attendanceDays,
								settings,
								// TODO: get the rest of the data from the server
							} = notification.data;

							// Final safety net (the lobby gate below normally catches this earlier).
							if (refuseIfE2eeUnsupported(endToEndEncryption)) break;

							// Clear any stale sessions from a prior long-disconnect reconnect
							// where the server closed the peer and sends roomReady again.
							dispatch(roomSessionsActions.removeAllRoomSessions());
							dispatch(roomSessionsActions.addRoomSession({
								sessionId,
								creationTimestamp,
								parent: true,
								...initialRoomSession,
							}));
							dispatch(meActions.setSessionId(sessionId));
							dispatch(settingsActions.setMaxActiveVideos(maxActiveVideos));
							dispatch(roomActions.updateRoom({
								breakoutsEnabled,
								chatEnabled,
								filesharingEnabled,
								raiseHandEnabled,
								reactionsEnabled,
								localRecordingEnabled,
								e2eeEnabled: endToEndEncryption,
								logo: safeImageUrl(settings.logo),
								backgroundImage: safeImageUrl(settings.background),
								videoCodec: settings.videoCodec ?? 'vp8',
								simulcast: settings.simulcast ?? true,
								audioCodec: settings.audioCodec ?? 'opus',
								screenSharingCodec: settings.screenSharingCodec ?? 'vp8',
								screenSharingSimulcast: settings.screenSharingSimulcast ?? true,
							}));

							dispatch(attendanceKept(attendanceDays));
							dispatch(signedInPeersActions.clear());

							const fromPrecall = getState().room.state !== 'joined';

							// A room that is ready again (a long reconnect) has to take the join again too.
							dispatch(roomActions.setEntered(false));
							dispatch(roomActions.setState('joined'));
							dispatch(joinRoom({ fromPrecall }));

							if (mediaService.monitor) {
								mediaService.monitor.callId = sessionId;
								mediaService.monitor.clientId = getState().me.id;
							}

							// A bot's samples are marked, so its figures are not read as a participant's.
							const { headless } = getState().room;
							const { botType, botId } = getState().me;

							mediaService.setMonitorAttachments({
								actualSessionId: sessionId,
								displayName: getState().settings.displayName,
								...(headless ? { headless: true, ...(botType ? { botType } : {}), ...(botId ? { botId } : {}) } : {}),
							});

							break;
						}

						case 'roomUpdate': {
							const {
								locked,
								chatEnabled,
								filesharingEnabled,
								raiseHandEnabled,
								reactionsEnabled,
								localRecordingEnabled,
								breakoutsEnabled,
								maxActiveVideos,
								settings,
							} = notification.data;

							dispatch(roomActions.updateRoom({
								chatEnabled,
								filesharingEnabled,
								raiseHandEnabled,
								reactionsEnabled,
								localRecordingEnabled,
								breakoutsEnabled,
								logo: safeImageUrl(settings.logo),
								backgroundImage: safeImageUrl(settings.background),
								videoCodec: settings.videoCodec ?? 'vp8',
								simulcast: settings.simulcast ?? true,
								audioCodec: settings.audioCodec ?? 'opus',
								screenSharingCodec: settings.screenSharingCodec ?? 'vp8',
								screenSharingSimulcast: settings.screenSharingSimulcast ?? true,
							}));
							dispatch(permissionsActions.setLocked(locked));
							dispatch(settingsActions.setMaxActiveVideos(maxActiveVideos));

							break;
						}

						case 'enteredLobby': {
							// Refuse here, before the user waits in the lobby for admission they can't use.
							if (refuseIfE2eeUnsupported(notification.data?.endToEndEncryption)) break;

							dispatch(roomActions.setState('lobby'));
							dispatch(setDisplayName(getState().settings.displayName));
							dispatch(setPicture(getState().me.picture || ''));
							break;
						}

						case 'activeSpeaker': {
							const { peerId, sessionId } = notification.data;
							const { id, sessionId: mySessionId } = getState().me;

							if (sessionId !== mySessionId) break;
							const isMe = peerId === id;

							dispatch(roomSessionsActions.setActiveSpeakerId({ sessionId, peerId, isMe }));
							break;
						}

						case 'meetingTokenRejected': {
							dispatch(meetingTokenRejected(notification.data.reason, notification.data));

							break;
						}

						case 'botRejected': {
							const reason = asBotRejection(notification.data?.reason);
							const { retry, firstRefusedAt } = botRetryPlan({ reason, botId: getState().me.botId, firstRefusedAt: botFirstRefusedAt, now: Date.now() });

							// The page of a job waits for the room to open again. Nothing is written
							// to the document meanwhile: a reason there tells the recorder it is over.
							if (retry) {
								botFirstRefusedAt = firstRefusedAt;
								dispatch(signalingActions.retry());

								break;
							}

							if (reason) dispatch(roomActions.setLeaveReason(reason));

							break;
						}

						case 'botJobs': {
							dispatch(botJobsActions.setJobs(notification.data?.jobs ?? []));

							break;
						}

						case 'botJobFailed': {
							const name = String(notification.data?.label ?? '');
							const busy = notification.data?.reason === 'providerBusy';

							dispatch(notificationsActions.enqueueNotification({
								message: busy ? botJobBusyLabel(name) : botJobFailedLabel(name),
								options: { variant: busy ? 'warning' : 'error', persist: true }
							}));

							break;
						}

						case 'moderator:kick': {
							dispatch(roomActions.setLeaveReason('kicked'));
							dispatch(leaveRoom());

							break;
						}

						case 'escapeMeeting': {
							dispatch(roomActions.setLeaveReason('meetingEnded'));
							dispatch(leaveRoom());

							break;
						}

						case 'timeLimitReached': {
							try {
								sessionStorage.setItem(JOIN_ERROR_KEY, meetingTimeLimitReachedLabel());
							} catch { /* sessionStorage may be unavailable (private mode), still leave */ }
							dispatch(roomActions.setLeaveReason('meetingEnded'));
							dispatch(leaveRoom());

							break;
						}

						case 'timeLimitLifted': {
							dispatch(roomActions.updateRoom({ timeLimitMinutes: undefined, timeLimitEndsAt: undefined }));

							break;
						}

						case 'newBreakoutRoom': {
							const { name, roomSessionId, creationTimestamp } = notification.data;

							dispatch(roomSessionsActions.addRoomSession({ name, sessionId: roomSessionId, creationTimestamp, ...initialRoomSession }));

							break;
						}

						case 'breakoutRoomClosed': {
							const { roomSessionId } = notification.data;

							dispatch(roomSessionsActions.removeRoomSession(roomSessionId));

							break;
						}

						case 'peerReconnected': {
							const {
								sessionId,
								roomSessionId,
								creationTimestamp,
								peers,
								chatHistory,
								fileHistory,
								locked,
								breakoutRooms,
								lobbyPeers,
								drawing,
								countdownTimer,
							} = notification.data;

							// roomSessionId is the main room's sessionId;
							// sessionId is the peer's current session (may differ if in a breakout room).
							const mainSessionId = roomSessionId ?? sessionId;

							dispatch(roomSessionsActions.removeAllRoomSessions());
							dispatch(roomSessionsActions.addRoomSession({
								sessionId: mainSessionId,
								creationTimestamp,
								parent: true,
								...initialRoomSession,
							}));
							dispatch(roomSessionsActions.addRoomSessions(breakoutRooms));
							dispatch(meActions.setSessionId(sessionId));

							if (mediaService.monitor) {
								mediaService.monitor.addClientJoinEvent({
									payload: {
										comment: 'Peer reconnected',
									}
								});
							}

							dispatch(peersActions.addPeers(peers));
							dispatch(lobbyPeersActions.setPeers(lobbyPeers ?? []));
							dispatch(signedInPeersActions.clear());
							dispatch(roomSessionsActions.addMessages({ sessionId: mainSessionId, messages: chatHistory }));
							dispatch(roomSessionsActions.addFiles({ sessionId: mainSessionId, files: fileHistory }));
							dispatch(permissionsActions.setLocked(Boolean(locked)));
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

							const lostAudio = getState().me.lostAudio;
							const lostVideo = getState().me.lostVideo;

							if (lostAudio) dispatch(meActions.setLostAudio(false));
							if (lostVideo) dispatch(meActions.setLostVideo(false));

							const { micEnabled, audioMuted } = getState().me;

							// Muted and off look alike in audioMuted; only a microphone that was on comes back.
							if (lostAudio || micEnabled) dispatch(updateMic({ startMuted: !lostAudio && audioMuted }));
							if (lostVideo || !getState().me.videoMuted) dispatch(updateWebcam());
							if (getState().me.extraVideoEnabled) dispatch(startExtraVideo());

							break;
						}

						case 'sessionIdChanged': {
							const {
								sessionId,
								chatHistory,
								fileHistory
							} = notification.data;

							dispatch(meActions.setSessionId(sessionId));

							mediaService.setMonitorAttachments({ actualSessionId: sessionId });

							if (chatHistory)
								dispatch(roomSessionsActions.addMessages({ sessionId, messages: chatHistory }));

							if (fileHistory)
								dispatch(roomSessionsActions.addFiles({ sessionId, files: fileHistory }));

							const lostAudio = getState().me.lostAudio;
							const lostVideo = getState().me.lostVideo;

							if (lostAudio) {
								dispatch(meActions.setLostAudio(false));
								dispatch(updateMic());
							}

							if (lostVideo) {
								dispatch(meActions.setLostVideo(false));
								dispatch(updateWebcam());
							}

							break;
						}
					}
				} catch (error) {
					logger.error('error on signalService "notification" event [error:%o]', error);
				}
			});
		}

		return next(action);
	};

	return middleware;
};

export default createRoomMiddleware;
