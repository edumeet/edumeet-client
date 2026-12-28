import { Middleware } from '@reduxjs/toolkit';
import { signalingActions } from '../slices/signalingSlice';
import { AppDispatch, MiddlewareOptions, RootState } from '../store';
import { peersActions } from '../slices/peersSlice';
import { signedInPeersActions } from '../slices/signedInPeersSlice';
import { LobbyPeer, lobbyPeersActions } from '../slices/lobbyPeersSlice';
import { setRaisedHand } from '../actions/meActions';
import { stopExtraVideo, stopMic, stopScreenSharing, stopWebcam } from '../actions/mediaActions';
import { roomSessionsActions } from '../slices/roomSessionsSlice';
import { settingsActions } from '../slices/settingsSlice';
import { p2pModeSelector } from '../selectors';
import { Logger } from '../../utils/Logger';
import edumeetConfig from '../../utils/edumeetConfig';
import { notificationsActions } from '../slices/notificationsSlice';
import { peerIsModeratorLabel, youAreModeratorLabel } from '../../components/translated/translatedComponents';
import { receivedReaction } from '../../utils/reactions';

const logger = new Logger('PeerMiddleware');

const createPeerMiddleware = ({
	signalingService,
	mediaService,
}: MiddlewareOptions): Middleware => {
	logger.debug('createPeerMiddleware()');

	const middleware: Middleware = ({
		getState,
		dispatch
	}: {
		getState: () => RootState;
		dispatch: AppDispatch,
	}) =>
		(next) => (action) => {
			if (signalingActions.connect.match(action)) {
				signalingService.on('notification', (notification) => {
					try {
						switch (notification.method) {
							case 'newPeer': {
								const {
									id,
									sessionId,
									displayName,
									picture,
									raisedHand,
									raisedHandTimestamp,
									recording,
									headless,
									moderator,
								} = notification.data;

								dispatch(peersActions.addPeer({
									id,
									sessionId,
									displayName,
									picture,
									raisedHand,
									raisedHandTimestamp,
									recording,
									headless,
									moderator,
									transcripts: [],
								}));

								break;
							}

							case 'signedInPeers': {
								const { peers, removed } = notification.data;

								dispatch(signedInPeersActions.update({ peers, removed }));

								break;
							}

							case 'peerModeratorChanged': {
								const { peerId, moderator } = notification.data;

								dispatch(peersActions.updatePeer({ id: peerId, moderator: Boolean(moderator) }));

								break;
							}

							// The last moderator of an unmanaged room left and the server passed moderation on
							case 'moderatorHandover': {
								const { peerId } = notification.data;
								const state = getState();
								const message = peerId === state.me.id
									? youAreModeratorLabel()
									: peerIsModeratorLabel(state.peers[peerId]?.displayName ?? '');

								dispatch(notificationsActions.enqueueNotification({ message, options: { variant: 'info' } }));

								break;
							}

							case 'peerClosed': {
								const { peerId } = notification.data;

								dispatch(peersActions.removePeer({ id: peerId }));

								break;
							}

							case 'changeSessionId': {
								const { peerId, sessionId, oldSessionId } = notification.data;

								dispatch(peersActions.setPeerSessionId({ id: peerId, sessionId, oldSessionId }));

								break;
							}

							case 'changeDisplayName':
							case 'changePicture':
							case 'recording':
							case 'raisedHand':
							case 'reaction': {
								const {
									peerId,
									displayName,
									picture,
									raisedHand,
									raisedHandTimestamp,
									reactionTimestamp,
									recording,
								} = notification.data;
								const reaction = receivedReaction(notification.data.reaction);

								const peer = getState().peers[peerId];

								dispatch(
									peersActions.updatePeer({
										id: peerId,
										displayName: displayName ?? peer?.displayName,
										picture,
										raisedHand,
										raisedHandTimestamp,
										reaction,
										reactionTimestamp,
										recording,
									})
								);

								if (reaction) {
									window.setTimeout(() => {
										dispatch(
											peersActions.updatePeer({
												id: peerId,
												reaction: null,
											})
										);
									}, edumeetConfig.reactionsTimeout || 10000);
								}

								break;
							}

							case 'parkedPeer': {
								const { peerId } = notification.data;

								dispatch(lobbyPeersActions.addPeer({ id: peerId }));

								break;
							}

							case 'parkedPeers': {
								const { lobbyPeers } = notification.data;

								lobbyPeers?.forEach((peer: LobbyPeer) => {
									dispatch(lobbyPeersActions.addPeer({ ...peer }));
								});

								break;
							}

							case 'lobby:peerClosed': {
								const { peerId } = notification.data;

								dispatch(lobbyPeersActions.removePeer({ id: peerId }));

								break;
							}

							case 'lobby:promotedPeer': {
								const { peerId } = notification.data;

								dispatch(lobbyPeersActions.removePeer({ id: peerId }));

								break;
							}

							case 'lobby:changeDisplayName':
							case 'lobby:changePicture': {
								const { peerId, picture, displayName } = notification.data;

								dispatch(
									lobbyPeersActions.updatePeer({
										id: peerId,
										displayName,
										picture,
									}));

								break;
							}

							case 'moderator:lowerHand': {
								dispatch(setRaisedHand(false));

								break;
							}

							case 'moderator:mute': {
								dispatch(stopMic());

								break;
							}

							case 'moderator:stopVideo': {
								dispatch(stopWebcam());
								dispatch(stopExtraVideo());

								break;
							}

							case 'moderator:stopScreenSharing': {
								dispatch(stopScreenSharing());

								break;
							}
						}
					} catch (error) {
						logger.error('error on signalService "notification" event [error:%o]', error);
					}
				});
			}

			if (settingsActions.setDisplayName.match(action)) {
				mediaService.setMonitorAttachments({ displayName: action.payload });
			}

			if (peersActions.addPeer.match(action)) {
				mediaService.addPeerId(action.payload.id);
			}

			if (peersActions.addPeers.match(action)) {
				action.payload.forEach((peer) => {
					mediaService.addPeerId(peer.id);
				});
			}

			if (peersActions.removePeer.match(action)) {
				mediaService.removePeerId(action.payload.id);
			}

			if (
				peersActions.addPeer.match(action) ||
				peersActions.addPeers.match(action) ||
				peersActions.removePeer.match(action) ||
				roomSessionsActions.addRoomSession.match(action) ||
				roomSessionsActions.removeRoomSession.match(action) ||
				roomSessionsActions.addRoomSessions.match(action)
			) {
				const oldP2pMode = p2pModeSelector(getState());

				next(action);

				const p2pMode = p2pModeSelector(getState());

				if (oldP2pMode !== p2pMode) {
					mediaService.setP2PMode(p2pMode);
				}

				return;
			}

			return next(action);
		};

	return middleware;
};

export default createPeerMiddleware;
