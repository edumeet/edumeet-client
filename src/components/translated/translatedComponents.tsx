import { intl } from '../../utils/intlManager';

export const noLabel = (): string => intl.formatMessage({
	id: 'label.no',
	defaultMessage: 'No'
});

export const noneLabel = (): string => intl.formatMessage({
	id: 'label.none',
	defaultMessage: 'None'
});

export const checkConnectionLabel = (): string => intl.formatMessage({
	id: 'label.checkConnection',
	defaultMessage: 'Check connection'
});

export const connectivityProblemTitleLabel = (): string => intl.formatMessage({
	id: 'connectivity.title',
	defaultMessage: 'Connection problem detected'
});

export const connectivityCheckTitleLabel = (): string => intl.formatMessage({
	id: 'connectivity.titleCheck',
	defaultMessage: 'Connection check'
});

export const connectivityProblemLabel = (): string => intl.formatMessage({
	id: 'connectivity.indicator',
	defaultMessage: 'Connection problem'
});

export const connectivityHealthyLabel = (): string => intl.formatMessage({
	id: 'connectivity.healthy',
	defaultMessage: 'Your connection looks fine. Nothing below reports a problem.'
});

export const connectivityNothingToReceiveLabel = (): string => intl.formatMessage({
	id: 'connectivity.nothingToReceive',
	defaultMessage: 'Nobody else is in the room, so there is nothing to receive.'
});

export const connectivityNothingSentLabel = (): string => intl.formatMessage({
	id: 'connectivity.nothingSent',
	defaultMessage: 'No audio or video is being sent to you right now, so there is nothing to receive.'
});

export const connectivityPendingLabel = (): string => intl.formatMessage({
	id: 'connectivity.pending',
	defaultMessage: 'Still setting up the connection. The steps below turn green as they complete.'
});

export const connectivityCandidatesLabel = (): string => intl.formatMessage({
	id: 'connectivity.candidates',
	defaultMessage: 'Network addresses found'
});

export const connectivityStunLabel = (): string => intl.formatMessage({
	id: 'connectivity.stun',
	defaultMessage: 'Server reachable (STUN/TURN)'
});

export const connectivityIcePathLabel = (): string => intl.formatMessage({
	id: 'connectivity.icePath',
	defaultMessage: 'Connection established'
});

export const connectivityDtlsLabel = (): string => intl.formatMessage({
	id: 'connectivity.dtls',
	defaultMessage: 'Encryption handshake (DTLS)'
});

export const connectivityOutboundLabel = (): string => intl.formatMessage({
	id: 'connectivity.outbound',
	defaultMessage: 'Sending media'
});

export const connectivityInboundLabel = (): string => intl.formatMessage({
	id: 'connectivity.inbound',
	defaultMessage: 'Receiving media'
});

export const connectivityCandidatesHintLabel = (): string => intl.formatMessage({
	id: 'connectivity.hint.candidates',
	defaultMessage: 'No local network address could be found. A VPN or virtual network adapter is the usual cause.'
});

export const connectivityStunHintLabel = (): string => intl.formatMessage({
	id: 'connectivity.hint.stun',
	defaultMessage: 'The media server is not answering. A firewall is most likely blocking UDP traffic to it.'
});

export const connectivityIcePathHintLabel = (): string => intl.formatMessage({
	id: 'connectivity.hint.icePath',
	defaultMessage: 'No usable network path to the server. UDP is probably blocked, so a TURN relay over TCP or TLS is needed.'
});

export const connectivityDtlsHintLabel = (): string => intl.formatMessage({
	id: 'connectivity.hint.dtls',
	defaultMessage: 'The network path works but the encryption handshake did not finish. A proxy or security appliance may be filtering DTLS.'
});

export const connectivityOutboundHintLabel = (): string => intl.formatMessage({
	id: 'connectivity.hint.outbound',
	defaultMessage: 'Your audio and video are not leaving this device. An outgoing firewall rule is the usual cause.'
});

export const connectivityInboundHintLabel = (): string => intl.formatMessage({
	id: 'connectivity.hint.inbound',
	defaultMessage: 'No audio or video is arriving. Incoming media is most likely being blocked upstream of this device.'
});

export const ownProblemLabel = (kind: 'loopback' | 'uplink' | 'downlink' | 'cpu' | 'capture' | 'loss' | 'sending'): string => {
	switch (kind) {
		case 'loopback':
			return intl.formatMessage({ id: 'problem.loopback', defaultMessage: 'Others hear this computer\'s sound instead of your voice. Choose your real microphone in the settings.' });
		case 'uplink':
			return intl.formatMessage({ id: 'problem.uplink', defaultMessage: 'Your upload is saturated. Turning off your camera or screen share helps.' });
		case 'downlink':
			return intl.formatMessage({ id: 'problem.downlink', defaultMessage: 'Your download is saturated. Stopping incoming video relieves it.' });
		case 'cpu':
			return intl.formatMessage({ id: 'problem.cpu', defaultMessage: 'This device is out of processing power. Closing other applications helps.' });
		case 'capture':
			return intl.formatMessage({ id: 'problem.capture', defaultMessage: 'Your camera or microphone stopped delivering media. Check the device.' });
		case 'loss':
			return intl.formatMessage({ id: 'problem.loss', defaultMessage: 'Your network is losing packets. Another network may work better.' });
		case 'sending':
			return intl.formatMessage({ id: 'problem.sending', defaultMessage: 'What others receive from you is poor.' });
	}
};

export const noVideoArrivingLabel = (displayName: string): string => intl.formatMessage({
	id: 'peer.noVideoArriving',
	defaultMessage: 'No video is arriving from {displayName}'
}, { displayName });

export const noAudioArrivingLabel = (displayName: string): string => intl.formatMessage({
	id: 'peer.noAudioArriving',
	defaultMessage: 'No audio is arriving from {displayName}'
}, { displayName });

export const noMediaArrivingLabel = (displayName: string): string => intl.formatMessage({
	id: 'peer.noMediaArriving',
	defaultMessage: 'No audio or video is arriving from {displayName}'
}, { displayName });

export const yesLabel = (): string => intl.formatMessage({
	id: 'label.yes',
	defaultMessage: 'Yes'
});

export const defaultLabel = (): string => intl.formatMessage({
	id: 'label.default',
	defaultMessage: 'Default'
});

export const defaultsLabel = (): string => intl.formatMessage({
	id: 'label.defaults',
	defaultMessage: 'Defaults'
});
export const defaultSettingsLabel = (): string => intl.formatMessage({
	id: 'label.defaultSettings',
	defaultMessage: 'Defaults'
});

export const userManagedRoomNumberLimitLabel = (): string => intl.formatMessage({
	id: 'label.defaults.userManagedRoomNumberLimit',
	defaultMessage: 'Number of rooms allowed in the tenant for one user'
});

export const numberLimitLabel = (): string => intl.formatMessage({
	id: 'label.defaults.numberLimit',
	defaultMessage: 'Number of rooms allowed in the tenant'
});

export const managerManagedRoomNumberLimitLabel = (): string => intl.formatMessage({
	id: 'label.defaults.managerManagedRoomNumberLimit',
	defaultMessage: 'Number of rooms allowed in the tenant for one manager user'
});

export const roomBackgroundURLLabel = (): string => intl.formatMessage({
	id: 'label.defaults.roomBackgroundURL',
	defaultMessage: 'Background Image URL'
});
export const roomLogoURLLabel = (): string => intl.formatMessage({
	id: 'label.defaults.roomLogoURL',
	defaultMessage: 'Logo Image URL'
});
export const roomTrackerLabel = (): string => intl.formatMessage({
	id: 'label.defaults.roomTracker',
	defaultMessage: 'Tracker (wss://fqdn/path)'
});
export const defaultRoleIdLabel = (): string => intl.formatMessage({
	id: 'label.defaults.defaultRoleId',
	defaultMessage: 'Default role'
});

export const maxFileSizedLabel = (): string => intl.formatMessage({
	id: 'label.defaults.maxFileSize',
	defaultMessage: 'Max file size'
});

export const typeLablel = (): string => intl.formatMessage({
	id: 'label.type',
	defaultMessage: 'Type'
});
export const parameterLabel = (): string => intl.formatMessage({
	id: 'label.parameter',
	defaultMessage: 'Parameter'
});
export const methodLabel = (): string => intl.formatMessage({
	id: 'label.method',
	defaultMessage: 'Method'
});
export const valueLabel = (): string => intl.formatMessage({
	id: 'label.value',
	defaultMessage: 'Value'
});
export const actionLabel = (): string => intl.formatMessage({
	id: 'label.action',
	defaultMessage: 'Action'
});
export const accessIdLabel = (): string => intl.formatMessage({
	id: 'label.accessId',
	defaultMessage: 'Access Id'
});

export const joinedRoomLabel = (): string => intl.formatMessage({
	id: 'room.joined',
	defaultMessage: 'You have joined the room'
});

export const errorJoiningRoomLabel = (): string => intl.formatMessage({
	id: 'room.errorJoiningRoom',
	defaultMessage: 'Error while joining the room'
});

export const peerJoinedRoomLabel = (displayName: string): string => intl.formatMessage({
	id: 'room.newPeer',
	defaultMessage: '{displayName} joined the room'
}, { displayName });

export const peersJoinedRoomLabel = (count: number): string => intl.formatMessage({
	id: 'room.newPeers',
	defaultMessage: '{count} people joined the room'
}, { count });

export const peerSentReactionLabel = (displayName: string, reaction: string): string => intl.formatMessage({
	id: 'room.reaction',
	defaultMessage: '{displayName} reacted with {reaction}'
}, { displayName, reaction });

export const yourNameLabel = (): string => intl.formatMessage({
	id: 'label.yourName',
	defaultMessage: 'Your name'
});

export const roomNameLabel = (): string => intl.formatMessage({
	id: 'label.roomName',
	defaultMessage: 'Room name'
});

export const raiseHandLabel = (): string => intl.formatMessage({
	id: 'tooltip.raisedHand',
	defaultMessage: 'Raise hand'
});

export const chatInputLabel = (): string => intl.formatMessage({
	id: 'label.chatInput',
	defaultMessage: 'Enter chat message...'
});

export const roomChatLabel = (): string => intl.formatMessage({
	id: 'label.roomChat',
	defaultMessage: 'Room chat'
});

export const directMessagesLabel = (): string => intl.formatMessage({
	id: 'label.directMessages',
	defaultMessage: 'Direct messages'
});

export const sendPrivateMessageLabel = (): string => intl.formatMessage({
	id: 'label.sendPrivateMessage',
	defaultMessage: 'Send private message'
});

export const privateChatInputLabel = (displayName: string): string => intl.formatMessage({
	id: 'label.privateChatInput',
	defaultMessage: 'Private message to {displayName}'
}, { displayName });

export const backToRoomChatLabel = (): string => intl.formatMessage({
	id: 'label.backToRoomChat',
	defaultMessage: 'Back to room chat'
});

export const hideConversationLabel = (): string => intl.formatMessage({
	id: 'label.hideConversation',
	defaultMessage: 'Hide conversation'
});

export const peerLeftMeetingLabel = (displayName: string): string => intl.formatMessage({
	id: 'label.peerLeftMeeting',
	defaultMessage: '{displayName} left the meeting'
}, { displayName });

export const chatMessageFailedLabel = (): string => intl.formatMessage({
	id: 'label.chatMessageFailed',
	defaultMessage: 'Could not deliver the message'
});

export const drawingChangeRefusedLabel = (): string => intl.formatMessage({
	id: 'label.drawingChangeRefused',
	defaultMessage: 'The others do not see the last change: there are too many drawings, or the change is too large.'
});

export const chatScrollToBottomLabel = (): string => intl.formatMessage({
	id: 'label.chatScrollToBottom',
	defaultMessage: 'Scroll to bottom'
});

export const breakoutRoomsLabel = (): string => intl.formatMessage({
	id: 'label.breakoutRooms',
	defaultMessage: 'Breakout rooms'
});

export const createBreakoutRoomLabel = (): string => intl.formatMessage({
	id: 'label.createBreakoutRoom',
	defaultMessage: 'Create'
});

export const newBreakoutRoomNameLabel = (): string => intl.formatMessage({
	id: 'label.newBreakoutRoomName',
	defaultMessage: 'Breakout room name'
});

export const joinBreakoutRoomLabel = (): string => intl.formatMessage({
	id: 'label.joinBreakoutRoom',
	defaultMessage: 'Join'
});

export const leaveBreakoutRoomLabel = (): string => intl.formatMessage({
	id: 'label.leaveBreakoutRoom',
	defaultMessage: 'Leave'
});

export const clearOutBreakoutRoomLabel = (): string => intl.formatMessage({
	id: 'label.clearOutBreakoutRoom',
	defaultMessage: 'Clear out'
});

export const removeBreakoutRoomLabel = (): string => intl.formatMessage({
	id: 'label.removeBreakoutRoom',
	defaultMessage: 'Remove'
});

export const shareLabel = (): string => intl.formatMessage({
	id: 'label.shareFile',
	defaultMessage: 'Share'
});

export const generalErrorLabel = (): string => intl.formatMessage({
	id: 'room.generalError',
	defaultMessage: 'An error has occurred, please reload the page'
});

export const extraVideoLabel = (): string => intl.formatMessage({
	id: 'room.extraVideo',
	defaultMessage: 'Extra video'
});

export const promotePeersLabel = (): string => intl.formatMessage({
	id: 'label.promoteAllPeers',
	defaultMessage: 'Promote all'
});

export const lobbyAdministrationLabel = (): string => intl.formatMessage({
	id: 'room.lobbyAdministration',
	defaultMessage: 'Lobby administration'
});

export const peersInLobbyLabel = (): string => intl.formatMessage({
	id: 'room.peersInLobby',
	defaultMessage: 'Participants in lobby'
});

export const promoteFromLobbyLabel = (): string => intl.formatMessage({
	id: 'tooltip.admitFromLobby',
	defaultMessage: 'Click to let them in'
});

export const roomLockedLabel = (): string => intl.formatMessage({
	id: 'room.lockedWait',
	defaultMessage: 'Locked - wait for the host to let you in'
});

export const confirmLeaveLabel = (): string => intl.formatMessage({
	id: 'room.leaveConfirmationMessage',
	defaultMessage: 'Do you want to leave the room?'
});

export const leaveRoomLabel = (): string => intl.formatMessage({
	id: 'room.leavingTheRoom',
	defaultMessage: 'Leaving the room'
});

export const showSelfViewLabel = (): string => intl.formatMessage({
	id: 'room.showSelfView',
	defaultMessage: 'Show self view video'
});

export const hideSelfViewLabel = (): string => intl.formatMessage({
	id: 'room.hideSelfView',
	defaultMessage: 'Hide self view video'
});

export const mirroredSelfViewLabel = (): string => intl.formatMessage({
	id: 'settings.mirrorOwnVideo',
	defaultMessage: 'Mirrored self view video'
});

export const selectBackgroundLabel = (): string => intl.formatMessage({
	id: 'settings.selectBackground',
	defaultMessage: 'Select background'
});

export const selectVideoBackgroundLabel = (): string => intl.formatMessage({
	id: 'settings.selectVideoBackground',
	defaultMessage: 'Select video background'
});

export const currentlySelectedLabel = (): string => intl.formatMessage({
	id: 'settings.currentlySelected',
	defaultMessage: 'Currently Selected'
});

export const groupAudioOnlyLabel = (): string => intl.formatMessage({
	id: 'settings.groupAudioOnlyLabel',
	defaultMessage: 'Group participants without video'
});

export const hideNoVideoParticipantsLabel = (): string => intl.formatMessage({
	id: 'settings.hideNoVideoParticipants',
	defaultMessage: 'Hide participants with no video'
});

export const otherParticipantsLabel = (count: number): string => intl.formatMessage({
	id: 'room.otherParticipants',
	defaultMessage: '{count, plural, one {# other participant} other {# other participants}}'
}, { count });

export const isSpeakingLabel = (displayName: string): string => intl.formatMessage({
	id: 'room.isSpeaking',
	defaultMessage: '{displayName} is speaking…'
}, { displayName });

export const botsInRoomLabel = (): string => intl.formatMessage({
	id: 'room.botsInRoom',
	defaultMessage: 'Bots in the room'
});

export const removeBotsLabel = (): string => intl.formatMessage({
	id: 'room.removeBots',
	defaultMessage: 'Remove all bots'
});

export const removeBotsConfirmLabel = (): string => intl.formatMessage({
	id: 'room.removeBotsConfirm',
	defaultMessage: 'The recorders and streamers in this room will be disconnected. Continue?'
});

export const removeBotLabel = (name: string): string => intl.formatMessage({
	id: 'room.removeBot',
	defaultMessage: 'Remove {name}'
}, { name });

export const removeBotConfirmLabel = (name: string): string => intl.formatMessage({
	id: 'room.removeBotConfirm',
	defaultMessage: '{name} will be disconnected. Continue?'
}, { name });

export const enableBackgroundEffectsOnExtraVideoLabel = (): string => intl.formatMessage({
	id: 'settings.enableBackgroundEffectsOnExtraVideoLabel',
	defaultMessage: 'Enable background effects on extra video'
});

export const addVideoLabel = (): string => intl.formatMessage({
	id: 'label.addVideo',
	defaultMessage: 'Add video'
});

export const showLobbyLabel = (): string => intl.formatMessage({
	id: 'tooltip.lobby',
	defaultMessage: 'Show lobby'
});

export const leaveLabel = (): string => intl.formatMessage({
	id: 'label.leave',
	defaultMessage: 'Leave'
});

export const helpLabel = (): string => intl.formatMessage({
	id: 'room.help',
	defaultMessage: 'Help'
});

export const aboutLabel = (): string => intl.formatMessage({
	id: 'room.about',
	defaultMessage: 'About'
});

export const shortcutKeysLabel = (): string => intl.formatMessage({
	id: 'room.shortcutKeys',
	defaultMessage: 'Shortcut keys'
});

export const loginLabel = (): string => intl.formatMessage({
	id: 'tooltip.login',
	defaultMessage: 'Log in'
});

export const logoutLabel = (): string => intl.formatMessage({
	id: 'tooltip.logout',
	defaultMessage: 'Log out'
});

export const enterRoomLabel = (): string => intl.formatMessage({
	id: 'label.enterRoom',
	defaultMessage: 'Enter room'
});

export const myRoomsLabel = (): string => intl.formatMessage({
	id: 'label.myRooms',
	defaultMessage: 'My rooms'
});

export const copyRoomLabel = (): string => intl.formatMessage({
	id: 'label.copyRoom',
	defaultMessage: 'Copy meeting link'
});

export const copiedRoomLabel = (): string => intl.formatMessage({
	id: 'label.copiedRoom',
	defaultMessage: 'Copied!'
});

export const joinLabel = (): string => intl.formatMessage({
	id: 'label.join',
	defaultMessage: 'Join'
});

export const moreActionsLabel = (): string => intl.formatMessage({
	id: 'label.moreActions',
	defaultMessage: 'More actions'
});

export const showParticipantsLabel = (): string => intl.formatMessage({
	id: 'tooltip.participants',
	defaultMessage: 'Show participants'
});

export const showSettingsLabel = (): string => intl.formatMessage({
	id: 'tooltip.settings',
	defaultMessage: 'Show settings'
});

export const leaveFullscreenLabel = (): string => intl.formatMessage({
	id: 'tooltip.leaveFullscreen',
	defaultMessage: 'Leave fullscreen'
});

export const enterFullscreenLabel = (): string => intl.formatMessage({
	id: 'tooltip.enterFullscreen',
	defaultMessage: 'Enter fullscreen'
});

export const newWindowLabel = (): string => intl.formatMessage({
	id: 'label.newWindow',
	defaultMessage: 'New window'
});

export const unlockRoomLabel = (): string => intl.formatMessage({
	id: 'tooltip.unLockRoom',
	defaultMessage: 'Unlock room'
});

export const lockRoomLabel = (): string => intl.formatMessage({
	id: 'tooltip.lockRoom',
	defaultMessage: 'Lock room'
});

export const audioUnsupportedLabel = (): string => intl.formatMessage({
	id: 'device.audioUnsupported',
	defaultMessage: 'Audio unsupported'
});

export const activateAudioLabel = (): string => intl.formatMessage({
	id: 'device.activateAudio',
	defaultMessage: 'Activate audio'
});

export const kickLabel = (): string => intl.formatMessage({
	id: 'tooltip.kickParticipant',
	defaultMessage: 'Kick out'
});

export const stopParticipantAudioLabel = (): string => intl.formatMessage({
	id: 'tooltip.muteParticipantAudioModerator',
	defaultMessage: 'Stop audio'
});

export const stopParticipantVideoLabel = (): string => intl.formatMessage({
	id: 'tooltip.muteParticipantVideoModerator',
	defaultMessage: 'Stop video'
});

export const stopParticipantScreenSharingLabel = (): string => intl.formatMessage({
	id: 'tooltip.muteScreenSharingModerator',
	defaultMessage: 'Stop screen share'
});

export const muteAllLabel = (): string => intl.formatMessage({
	id: 'room.muteAll',
	defaultMessage: 'Mute all'
});

export const stopAllVideoLabel = (): string => intl.formatMessage({
	id: 'room.stopAllVideo',
	defaultMessage: 'Stop all video'
});

export const stopAllScreensharingLabel = (): string => intl.formatMessage({
	id: 'room.stopAllScreenSharing',
	defaultMessage: 'Stop all screensharing'
});

export const closeMeetingLabel = (): string => intl.formatMessage({
	id: 'room.closeMeeting',
	defaultMessage: 'Close meeting for all'
});

export const muteAllConfirmLabel = (): string => intl.formatMessage({
	id: 'room.muteAllConfirm',
	defaultMessage: 'Mute the microphone of everyone in the room?'
});

export const stopAllVideoConfirmLabel = (): string => intl.formatMessage({
	id: 'room.stopAllVideoConfirm',
	defaultMessage: 'Turn off the cameras of everyone in the room?'
});

export const stopAllScreensharingConfirmLabel = (): string => intl.formatMessage({
	id: 'room.stopAllScreenSharingConfirm',
	defaultMessage: 'Stop screen sharing for everyone in the room?'
});

export const closeMeetingConfirmLabel = (): string => intl.formatMessage({
	id: 'room.closeMeetingConfirm',
	defaultMessage: 'Close the meeting and disconnect everyone in the room?'
});

export const muteAudioLabel = (): string => intl.formatMessage({
	id: 'device.muteAudio',
	defaultMessage: 'Mute audio'
});

export const unmuteAudioLabel = (): string => intl.formatMessage({
	id: 'device.unMuteAudio',
	defaultMessage: 'Unmute audio'
});

export const videoUnsupportedLabel = (): string => intl.formatMessage({
	id: 'device.videoUnsupported',
	defaultMessage: 'Video unsupported'
});

export const stopVideoLabel = (): string => intl.formatMessage({
	id: 'device.stopVideo',
	defaultMessage: 'Stop video'
});

export const startVideoLabel = (): string => intl.formatMessage({
	id: 'device.startVideo',
	defaultMessage: 'Start video'
});

export const stopReceivingVideoLabel = (): string => intl.formatMessage({
	id: 'device.stopReceivingVideo',
	defaultMessage: 'Stop receiving video'
});

export const startReceivingVideoLabel = (): string => intl.formatMessage({
	id: 'device.startReceivingVideo',
	defaultMessage: 'Start receiving video'
});

export const receivingVideoStoppedLabel = (): string => intl.formatMessage({
	id: 'device.receivingVideoStopped',
	defaultMessage: 'Not receiving video from other participants. Click to start receiving again'
});

export const startExtraVideoLabel = (): string => intl.formatMessage({
	id: 'label.addVideo',
	defaultMessage: 'Add video'
});

export const screenSharingUnsupportedLabel = (): string =>
	intl.formatMessage({
		id: 'device.screenSharingUnsupported',
		defaultMessage: 'Screen sharing not supported'
	});

export const stopScreenSharingLabel = (): string => intl.formatMessage({
	id: 'device.stopScreenSharing',
	defaultMessage: 'Stop screen sharing'
});

export const sharingYourScreenLabel = (): string => intl.formatMessage({
	id: 'device.sharingYourScreen',
	defaultMessage: 'You are sharing your screen'
});

export const startScreenSharingLabel = (): string => intl.formatMessage({
	id: 'device.startScreenSharing',
	defaultMessage: 'Start screen sharing'
});

export const shareScreenLabel = (): string => intl.formatMessage({
	id: 'device.shareScreen',
	defaultMessage: 'Share screen'
});

export const startRecordingLabel = (): string => intl.formatMessage({
	id: 'tooltip.startLocalRecording',
	defaultMessage: 'Start local recording'
});

export const stopRecordingLabel = (): string => intl.formatMessage({
	id: 'tooltip.stopLocalRecording',
	defaultMessage: 'Stop local recording'
});

export const meLabel = (): string => intl.formatMessage({
	id: 'room.me',
	defaultMessage: 'Me'
});

export const participantsLabel = (): string => intl.formatMessage({
	id: 'label.participants',
	defaultMessage: 'Participants'
});

export const escapeMeetingLabel = (): string => intl.formatMessage({
	id: 'label.escapeMeeting',
	defaultMessage: 'Escape meeting'
});

export const filesharingLabel = (): string => intl.formatMessage({
	id: 'filesharing.filesharing',
	defaultMessage: 'Filesharing'
});

export const filesharingTooBigLabel = (): string => intl.formatMessage({
	id: 'filesharing.filesharingTooBig',
	defaultMessage: 'Filesize is too big!'
});

export const noFilesLabel = (): string => intl.formatMessage({
	id: 'filesharing.noFiles',
	defaultMessage: 'No files'
});

export const shareFileLabel = (): string => intl.formatMessage({
	id: 'label.shareFile',
	defaultMessage: 'Share file'
});

export const startingFileSharingLabel = (): string => intl.formatMessage({
	id: 'filesharing.startingFileShare',
	defaultMessage: 'Attempting to share file'
});

export const downloadFileLabel = (): string => intl.formatMessage({
	id: 'filesharing.download',
	defaultMessage: 'Download'
});

export const addImageLabel = (): string => intl.formatMessage({
	id: 'label.addImage',
	defaultMessage: 'Add image'
});

export const imageNotAddedLabel = (fileName: string): string => intl.formatMessage({
	id: 'label.imageNotAdded',
	defaultMessage: 'Could not add {fileName}.'
}, { fileName });

export const saveFileLabel = (): string => intl.formatMessage({
	id: 'filesharing.save',
	defaultMessage: 'Save'
});

export const saveFileErrorLabel = (): string => intl.formatMessage({
	id: 'filesharing.saveFileError',
	defaultMessage: 'Error saving file'
});

export const downloadFileErrorLabel = (): string => intl.formatMessage({
	id: 'filesharing.downloadError',
	defaultMessage: 'Download failed'
});

export const filesharingUnsupportedLabel = (): string =>
	intl.formatMessage({
		id: 'label.fileSharingUnsupported',
		defaultMessage: 'File sharing not supported'
	});

export const startTranscribingLabel = (): string => intl.formatMessage({
	id: 'tooltip.startTranscribing',
	defaultMessage: 'Start transcribing'
});

export const stopTranscribingLabel = (): string => intl.formatMessage({
	id: 'tooltip.stopTranscribing',
	defaultMessage: 'Stop transcribing'
});

export const chatLabel = (): string => intl.formatMessage({
	id: 'label.chat',
	defaultMessage: 'Chat'
});

export const showChatLabel = (): string => intl.formatMessage({
	id: 'label.showChat',
	defaultMessage: 'Open chat'
});

export const disableAllMediaLabel = (): string => intl.formatMessage({
	id: 'devices.disableBothMicrophoneAndCamera',
	defaultMessage: 'Disable both Microphone And Camera'
});

export const enableCameraLabel = (): string => intl.formatMessage({
	id: 'devices.enableOnlyCamera',
	defaultMessage: 'Enable only Camera'
});

export const enableMicrophoneLabel = (): string => intl.formatMessage({
	id: 'devices.enableOnlyMicrophone',
	defaultMessage: 'Enable only Microphone'
});

export const enableAllMediaLabel = (): string => intl.formatMessage({
	id: 'devices.enableBothMicrophoneAndCamera',
	defaultMessage: 'Enable both Microphone And Camera'
});

export const devicesChangedLabel = (): string => intl.formatMessage({
	id: 'devices.devicesChanged',
	defaultMessage: 'Your devices changed, configure your devices in the settings dialog'
});

export const selectLanguageLabel = (): string => intl.formatMessage({
	id: 'settings.language',
	defaultMessage: 'Select language'
});

export const moderatorActionsLabel = (): string => intl.formatMessage({
	id: 'room.moderatoractions',
	defaultMessage: 'Moderator actions'
});

export const clearChatLabel = (): string => intl.formatMessage({
	id: 'room.clearChat',
	defaultMessage: 'Clear chat'
});

export const clearFilesLabel = (): string => intl.formatMessage({
	id: 'room.clearFiles',
	defaultMessage: 'Clear files'
});

export const settingsLabel = (): string => intl.formatMessage({
	id: 'settings.settings',
	defaultMessage: 'Settings'
});

export const openSettingsLabel = (): string => intl.formatMessage({
	id: 'label.openSettings',
	defaultMessage: 'Open settings'
});

export const aloneInRoomLabel = (): string => intl.formatMessage({
	id: 'room.aloneInRoom',
	defaultMessage: 'Nobody else is here yet'
});

export const roomInformationLabel = (): string => intl.formatMessage({
	id: 'label.roomInformation',
	defaultMessage: 'Room information'
});

export const closeLabel = (): string => intl.formatMessage({
	id: 'label.close',
	defaultMessage: 'Close'
});

export const applyLabel = (): string => intl.formatMessage({
	id: 'label.apply',
	defaultMessage: 'Apply'
});

export const removeAllImagesLabel = (): string => intl.formatMessage({
	id: 'label.removeAllImages',
	defaultMessage: 'Remove all images'
});

export const removeAllImagesConfirmLabel = (): string => intl.formatMessage({
	id: 'label.removeAllImagesConfirm',
	defaultMessage: 'All your images will be removed from this device.'
});

export const removeAllImagesInUseLabel = (): string => intl.formatMessage({
	id: 'label.removeAllImagesInUse',
	defaultMessage: 'This also removes the image you are using as a background.'
});

export const cameraBackgroundToBlurLabel = (): string => intl.formatMessage({
	id: 'label.cameraBackgroundToBlur',
	defaultMessage: 'Your camera background then changes to blur.'
});

export const imagesStayOnDeviceLabel = (): string => intl.formatMessage({
	id: 'label.imagesStayOnDevice',
	defaultMessage: 'Your images stay on this device. If other people use it too, remove them when you are done.'
});

export const roomBgLabel = (): string => intl.formatMessage({
	id: 'label.roomBackground',
	defaultMessage: 'Room background'
});

export const mediaSettingsLabel = (): string => intl.formatMessage({
	id: 'label.media',
	defaultMessage: 'Media'
});

export const appearanceSettingsLabel = (): string => intl.formatMessage({
	id: 'label.appearance',
	defaultMessage: 'Appearance'
});

export const advancedSettingsLabel = (): string => intl.formatMessage({
	id: 'label.advanced',
	defaultMessage: 'Advanced'
});

export const managementSettingsLabel = (): string => intl.formatMessage({
	id: 'label.management',
	defaultMessage: 'Management'
});

export const audioInputDeviceLabel = (): string => intl.formatMessage({
	id: 'settings.audioInput',
	defaultMessage: 'Audio input device'
});

export const audioOutputDeviceLabel = (): string => intl.formatMessage({
	id: 'settings.audioOutput',
	defaultMessage: 'Audio output device'
});

export const testAudioOutputLabel = (): string => intl.formatMessage({
	id: 'settings.testAudioOutput',
	defaultMessage: 'Test Audio output'
});

export const tryToLoadAudioDevices = (): string => intl.formatMessage({
	id: 'settings.tryToLoadAudioDevices',
	defaultMessage: 'Try to load audio devices'
});

export const selectAudioInputDeviceLabel = (): string => intl.formatMessage({
	id: 'settings.selectAudioInput',
	defaultMessage: 'Select audio input device'
});

export const selectAudioOutputDeviceLabel = (): string => intl.formatMessage({
	id: 'settings.selectAudioOutput',
	defaultMessage: 'Select audio output device'
});

export const noAudioInputDevicesLabel = (): string => intl.formatMessage({
	id: 'settings.cantSelectAudioInput',
	defaultMessage: 'Unable to select audio input device'
});

export const androidAudioInputHintLabel = (): string => intl.formatMessage({
	id: 'settings.audioInputAndroidHint',
	defaultMessage: 'On Android, this also selects the speaker.'
});

export const iosAudioOutputHintLabel = (): string => intl.formatMessage({
	id: 'settings.audioOutputIosHint',
	defaultMessage: 'To change the speaker, use Control Center.'
});

export const switchCameraLabel = (): string => intl.formatMessage({
	id: 'label.switchCamera',
	defaultMessage: 'Switch camera'
});

export const inviteToMeetingLabel = (): string => intl.formatMessage({
	id: 'label.inviteToMeeting',
	defaultMessage: 'Invite to the meeting'
});

export const minimizeLabel = (): string => intl.formatMessage({
	id: 'label.minimize',
	defaultMessage: 'Minimize'
});

export const microphoneOffAfterPhoneCallLabel = (): string => intl.formatMessage({
	id: 'devices.microphoneOffAfterPhoneCall',
	defaultMessage: 'Microphone is off after the phone call'
});

export const turnOnLabel = (): string => intl.formatMessage({
	id: 'label.turnOn',
	defaultMessage: 'Turn on'
});

export const noAudioOutputDevicesLabel = (): string => intl.formatMessage({
	id: 'settings.cantSelectAudioOutput',
	defaultMessage: 'Unable to select audio output device'
});

export const videoDeviceLabel = (): string => intl.formatMessage({
	id: 'settings.camera',
	defaultMessage: 'Camera'
});

export const selectVideoDeviceLabel = (): string => intl.formatMessage({
	id: 'settings.selectCamera',
	defaultMessage: 'Select video device'
});

export const noVideoDevicesLabel = (): string => intl.formatMessage({
	id: 'settings.cantSelectCamera',
	defaultMessage: 'Unable to select video device'
});

export const muteParticipantVideoLabel = (): string => intl.formatMessage({
	id: 'tooltip.muteParticipantVideo',
	defaultMessage: 'Mute video'
});

export const unMuteParticipantVideoLabel = (): string => intl.formatMessage({
	id: 'tooltip.unMuteParticipantVideo',
	defaultMessage: 'Unmute video'
});

export const mutedPTTLabel = (): string => intl.formatMessage({
	id: 'me.mutedPTT',
	defaultMessage: 'You are muted, hold down SPACE-BAR to talk'
});

export const audioPlaybackBlockedLabel = (): string => intl.formatMessage({
	id: 'room.audioPlaybackBlocked',
	defaultMessage: 'Your browser blocked the sound. Click anywhere to hear the others.'
});

export const usePTTLabel = (): string => intl.formatMessage({
	id: 'label.usePTT',
	defaultMessage: 'Use Push-to-Talk'
});

export const audioSettingsLabel = (): string => intl.formatMessage({
	id: 'label.audioSettings',
	defaultMessage: 'Audio settings'
});

export const selectAudioPresetLabel = (): string => intl.formatMessage({
	id: 'settings.audioPreset',
	defaultMessage: 'Select the audio preset'
});

export const advancedAudioSettingsLabel = (): string => intl.formatMessage({
	id: 'settings.showAdvancedAudio',
	defaultMessage: 'Advanced audio settings'
});

export const echoCancellationLabel = (): string => intl.formatMessage({
	id: 'settings.echoCancellation',
	defaultMessage: 'Echo cancellation'
});

export const autoGainControlLabel = (): string => intl.formatMessage({
	id: 'settings.autoGainControl',
	defaultMessage: 'Auto gain control'
});

export const noiseSuppressionLabel = (): string => intl.formatMessage({
	id: 'settings.noiseSuppression',
	defaultMessage: 'Noise suppression'
});

export const voiceDetectionThresholdLabel = (): string => intl.formatMessage({
	id: 'settings.voiceDetectionThreshold',
	defaultMessage: 'Voice detection threshold'
});

export const voiceDetectionThresholdHintLabel = (): string => intl.formatMessage({
	id: 'settings.voiceDetectionThresholdHint',
	defaultMessage: 'Your volume indicator and the muted warning ignore sound below this level'
});

export const selectAudioSampleRateLabel = (): string => intl.formatMessage({
	id: 'settings.sampleRate',
	defaultMessage: 'Select the audio sample rate'
});

export const selectAudioChannelCountLabel = (): string => intl.formatMessage({
	id: 'settings.channelCount',
	defaultMessage: 'Select the audio channel count'
});

export const selectAudioSampleSizeLabel = (): string => intl.formatMessage({
	id: 'settings.sampleSize',
	defaultMessage: 'Select the audio sample size'
});

export const enableOpusDtxLabel = (): string => intl.formatMessage({
	id: 'settings.opusDtx',
	defaultMessage: 'Enable Opus Discontinuous Transmission (DTX)'
});

export const enableOpusFecLabel = (): string => intl.formatMessage({
	id: 'settings.opusFec',
	defaultMessage: 'Enable Opus Forward Error Correction (FEC)'
});

export const selectOpusPtimeLabel = (): string => intl.formatMessage({
	id: 'settings.opusPtime',
	defaultMessage: 'Select the Opus frame size'
});

export const setLastNLabel = (): string => intl.formatMessage({
	id: 'settings.lastN',
	defaultMessage: 'Visible participants (including you)'
});

export const backgroundBlurLabel = (): string => intl.formatMessage({
	id: 'settings.backgroundBlur',
	defaultMessage: 'Background blur'
});

export const videoBackgroundLabel = (): string => intl.formatMessage({
	id: 'settings.videoBackground',
	defaultMessage: 'Background'
});

export const videoBackgroundOffLabel = (): string => intl.formatMessage({
	id: 'settings.videoBackgroundOff',
	defaultMessage: 'Off'
});

export const videoBackgroundFailedLabel = (): string => intl.formatMessage({
	id: 'settings.videoBackgroundFailed',
	defaultMessage: 'The video background could not be started. Choose "{off}" and turn the camera on, or reload the page and try again.'
}, { off: videoBackgroundOffLabel() });

export const videoBackgroundBlurLabel = (): string => intl.formatMessage({
	id: 'settings.videoBackgroundBlur',
	defaultMessage: 'Blur'
});

export const videoBackgroundImageLabel = (): string => intl.formatMessage({
	id: 'settings.videoBackgroundImage',
	defaultMessage: 'Image'
});

export const videoContainLabel = (): string => intl.formatMessage({
	id: 'settings.containVideo',
	defaultMessage: 'Uncrop my video'
});

export const videoSettingsLabel = (): string => intl.formatMessage({
	id: 'label.videoSettings',
	defaultMessage: 'Video settings'
});

export const advancedVideoSettingsLabel = (): string => intl.formatMessage({
	id: 'settings.showAdvancedVideo',
	defaultMessage: 'Advanced video settings'
});

export const selectResolutionLabel = (): string => intl.formatMessage({
	id: 'settings.resolution',
	defaultMessage: 'Select your video resolution'
});

export const lowResolutionLabel = (): string => intl.formatMessage({
	id: 'label.low',
	defaultMessage: 'Low'
});

export const mediumResolutionLabel = (): string => intl.formatMessage({
	id: 'label.medium',
	defaultMessage: 'Medium'
});

export const highResolutionLabel = (): string => intl.formatMessage({
	id: 'label.high',
	defaultMessage: 'High (HD)'
});

export const veryHighResolutionLabel = (): string => intl.formatMessage({
	id: 'label.veryHigh',
	defaultMessage: 'Very high (FHD)'
});

export const ultraResolutionLabel = (): string => intl.formatMessage({
	id: 'label.ultra',
	defaultMessage: 'Ultra (UHD)'
});

export const selectWebcamFrameRateLabel = (): string => intl.formatMessage({
	id: 'settings.webcamFrameRate',
	defaultMessage: 'Select your webcam frame rate'
});

export const selectScreenSharingFrameRateLabel = (): string => intl.formatMessage({
	id: 'settings.screenSharingFrameRate',
	defaultMessage: 'Select your screen sharing frame rate'
});

export const selectRecordingsPreferredMimeTypeLabel = (): string => intl.formatMessage({
	id: 'settings.recordingsPreferredMimeType',
	defaultMessage: 'Select your preferred recording mime type'
});

export const savingRecordingLabel = (): string => intl.formatMessage({
	id: 'room.savingRecording',
	defaultMessage: 'Saving recording'
});

export const recoverRecordingTitleLabel = (): string => intl.formatMessage({
	id: 'room.recoverRecordingTitle',
	defaultMessage: 'Unsaved recording found'
});

export const recoverRecordingTextLabel = (): string => intl.formatMessage({
	id: 'room.recoverRecordingText',
	defaultMessage: 'A recording from an interrupted session is still stored in this browser. Save it now, or discard it.'
});

export const recoverRecordingDeleteLabel = (): string => intl.formatMessage({
	id: 'room.recoverRecordingDelete',
	defaultMessage: 'Delete video'
});

export const recoverRecordingSaveLabel = (): string => intl.formatMessage({
	id: 'room.recoverRecordingSave',
	defaultMessage: 'Save recording'
});

export const localRecordingFailedLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingFailed',
	defaultMessage: 'The recording failed'
});

export const localRecordingGoneLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingGone',
	defaultMessage: 'There is no unsaved recording left'
});

export const localRecordingSplitLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingSplit',
	defaultMessage: 'Storage is running low. The recording was saved and a new one was started'
});

export const localRecordingNotStartedLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingNotStarted',
	defaultMessage: 'Recording was not started'
});

export const localRecordingPendingLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingPending',
	defaultMessage: 'Save or discard the unsaved recording before starting a new one'
});

export const localRecordingPickerClosedLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingPickerClosed',
	defaultMessage: 'The browser closed the save dialog, please try again'
});

export const localRecordingSaveFailedLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingSaveFailed',
	defaultMessage: 'Could not save the recording'
});

export const localRecordingUnsupportedLabel = (): string => intl.formatMessage({
	id: 'room.localRecordingUnsupported',
	defaultMessage: 'Recording is not supported in this browser'
});

export const manualRecordingMimeTypeLabel = (): string => intl.formatMessage({
	id: 'settings.manualRecordingMimeType',
	defaultMessage: 'Choose the recording format manually'
});

export const recordingBrowserDefaultLabel = (): string => intl.formatMessage({
	id: 'settings.recordingBrowserDefault',
	defaultMessage: 'browser default'
});

export const showStatsLabel = (): string => intl.formatMessage({
	id: 'label.showStats',
	defaultMessage: 'Show stats'
});

export const enableNotificationSoundsLabel = (): string => intl.formatMessage({
	id: 'settings.notificationSounds',
	defaultMessage: 'Notification sounds'
});

export const enableVerticallyStackedSidePanels = (): string => intl.formatMessage({
	id: 'settings.verticallyStackedSidePanels',
	defaultMessage: 'Vertically stacked side panels'
});

export const resizeSidePanelsLabel = (): string => intl.formatMessage({
	id: 'label.resizeSidePanels',
	defaultMessage: 'Resize side panels'
});

export const resizeVideoAreasLabel = (): string => intl.formatMessage({
	id: 'label.resizeVideoAreas',
	defaultMessage: 'Resize video areas'
});

export const resizeParticipantListAndChatLabel = (): string => intl.formatMessage({
	id: 'label.resizeParticipantListAndChat',
	defaultMessage: 'Resize participant list and chat'
});

export const enableConfirmOnExit = (): string => intl.formatMessage({
	id: 'settings.confirmOnExit',
	defaultMessage: 'Confirm on exit'
});

export const enableBlurBackground = (): string => intl.formatMessage({
	id: 'settings.enableBlurBackground',
	defaultMessage: 'Enable blur background effect'
});

export const blurBackgroundNotSupported = (): string => intl.formatMessage({
	id: 'settings.blurBackgroundNotSupported',
	defaultMessage: 'Blur background effect not supported'
});

export const mgmtSvcUnavailable = (): string => intl.formatMessage({
	id: 'svc.mgmtUnavailable',
	defaultMessage: 'Management service: Unavailable'
});

export const mediaNodeSvcUnavailable = (): string => intl.formatMessage({
	id: 'svc.mediaNodeUnavailable',
	defaultMessage: 'Media-node service: Unavailable'
});

export const mediaNodeConnectionError = (): string => intl.formatMessage({
	id: 'svc.mediaConnectionNodeError',
	defaultMessage: 'Media-node service: Connection error'
});

export const mediaNodeConnectionSuccess = (): string => intl.formatMessage({
	id: 'svc.mediaConnectionNodeSuccess',
	defaultMessage: 'Media-Node service: Got connection'
});

export const roomServerConnectionError = (message: string): string => intl.formatMessage({
	id: 'svc.roomServerConnectionError',
	defaultMessage: 'Room-server: {message}'
}, { message });

export const tenantSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementTenantSettings',
	defaultMessage: 'Tenant settings'
});
export const roomSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementRoomSettings',
	defaultMessage: 'Room settings'
});
export const userSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementUserSettings',
	defaultMessage: 'User settings'
});
export const groupSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementGroupSettings',
	defaultMessage: 'Group settings'
});
export const roleSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementRoleSettings',
	defaultMessage: 'Role settings'
});
export const ruleSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementRuleSettings',
	defaultMessage: 'Rule settings'
});
export const imprintLabel = (): string => intl.formatMessage({
	id: 'label.imprint',
	defaultMessage: 'Impressum'
});
export const privacyLabel = (): string => intl.formatMessage({
	id: 'label.privacy',
	defaultMessage: 'Privacy'
});
export const joinConsentLabel = (): string => intl.formatMessage({
	id: 'label.joinConsent',
	defaultMessage: 'By joining, you accept our'
});
export const privacyPolicyLabel = (): string => intl.formatMessage({
	id: 'label.privacyPolicy',
	defaultMessage: 'Privacy Policy'
});
export const countdownTimerTitleLabel = (): string => intl.formatMessage({
	id: 'label.countdownTimer.title',
	defaultMessage: 'Countdown timer'
});

export const countdownTimerStartLabel = (): string => intl.formatMessage({
	id: 'label.countdownTimer.start',
	defaultMessage: 'Start'
});

export const countdownTimerStopLabel = (): string => intl.formatMessage({
	id: 'label.countdownTimer.stop',
	defaultMessage: 'Stop'
});

export const countdownTimerEnableLabel = (): string => intl.formatMessage({
	id: 'label.countdownTimer.enable',
	defaultMessage: 'Enable'
});

export const countdownTimerDisableLabel = (): string => intl.formatMessage({
	id: 'label.countdownTimer.disable',
	defaultMessage: 'Disable'
});

export const countdownTimerSetLabel = (): string => intl.formatMessage({
	id: 'label.countdownTimer.set',
	defaultMessage: 'Set'
});
export const countdownTimerFinishedLabel = (): string => intl.formatMessage({
	id: 'label.countdownTimer.finished',
	defaultMessage: 'Time is up!'
});

export const startDrawingLabel = (): string => intl.formatMessage({
	id: 'room.startDrawing',
	defaultMessage: 'Start drawing'
});

export const stopDrawingLabel = (): string => intl.formatMessage({
	id: 'room.stopDrawing',
	defaultMessage: 'Stop drawing'
});

export const removeDrawingLabels = (): string => intl.formatMessage({
	id: 'room.removeDrawings',
	defaultMessage: 'Remove drawings for all'
});

export const drawingRemovedLabel = (): string => intl.formatMessage({
	id: 'room.drawingsRemoved',
	defaultMessage: 'The drawings have been removed'
});

export const startDrawingModeLabel = (): string => intl.formatMessage({
	id: 'room.startDrawingMode',
	defaultMessage: 'The drawing mode has been started'
});

export const stopDrawingModeLabel = (): string => intl.formatMessage({
	id: 'room.stopDrawingMode',
	defaultMessage: 'The drawing mode has been stopped'
});

export const managementRoomSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementRoomSettingsLabel',
	defaultMessage: 'Room settings'
});
export const managementAdvancedSettingsLabel = (): string => intl.formatMessage({
	id: 'label.managementAdvancedSettingsLabel',
	defaultMessage: 'Advanced management settings'
});
export const claimRoomLabel = (): string => intl.formatMessage({
	id: 'label.managementClaimRoomLabel',
	defaultMessage: 'Claim current room'
});
export const editRoomLabel = (): string => intl.formatMessage({
	id: 'label.managementEditRoomLabel',
	defaultMessage: 'Edit current room'
});
export const tenantsLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants',
	defaultMessage: 'Tenants'
});
export const tenantLabel = (): string => intl.formatMessage({
	id: 'label.management.tenant',
	defaultMessage: 'Tenant'
});
export const roomsLabel = (): string => intl.formatMessage({
	id: 'label.management.rooms',
	defaultMessage: 'Rooms'
});
export const roomLabel = (): string => intl.formatMessage({
	id: 'label.management.room',
	defaultMessage: 'Room'
});
export const usersLabel = (): string => intl.formatMessage({
	id: 'label.management.users',
	defaultMessage: 'Users'
});
export const userLabel = (): string => intl.formatMessage({
	id: 'label.management.user',
	defaultMessage: 'User'
});
export const groupsLabel = (): string => intl.formatMessage({
	id: 'label.management.groups',
	defaultMessage: 'Groups'
});
export const groupLabel = (): string => intl.formatMessage({
	id: 'label.management.group',
	defaultMessage: 'Group'
});
export const groupRolesLabel = (): string => intl.formatMessage({
	id: 'label.management.groupRole',
	defaultMessage: 'Group roles'
});
export const groupUsersLabel = (): string => intl.formatMessage({
	id: 'label.management.groupUser',
	defaultMessage: 'User groups'
});
export const rolesLabel = (): string => intl.formatMessage({
	id: 'label.management.roles',
	defaultMessage: 'Roles'
});
export const roleLabel = (): string => intl.formatMessage({
	id: 'label.management.role',
	defaultMessage: 'Role'
});
export const defaultRoleLabel = (): string => intl.formatMessage({
	id: 'label.management.defaultRole',
	defaultMessage: 'Default Role'
});
export const rulesLabel = (): string => intl.formatMessage({
	id: 'label.management.rules',
	defaultMessage: 'Rules'
});
export const chooseComponentLabel = (): string => intl.formatMessage({
	id: 'label.management.chooseComponent',
	defaultMessage: 'Select an item to load a component'
});
export const edumeetManagementClientLabel = (): string => intl.formatMessage({
	id: 'label.management.edumeetManagementClient',
	defaultMessage: 'eduMEET Management client'
});
export const tenantOwnersLabel = (): string => intl.formatMessage({
	id: 'label.management.tenantOwners',
	defaultMessage: 'Tenant owners'
});
export const tenantOwnerLabel = (): string => intl.formatMessage({
	id: 'label.management.tenantOwner',
	defaultMessage: 'Tenant owner'
});
export const tenantAdminsLabel = (): string => intl.formatMessage({
	id: 'label.management.tenantAdmins',
	defaultMessage: 'Tenant admins'
});
export const tenantAdminLabel = (): string => intl.formatMessage({
	id: 'label.management.tenantAdmin',
	defaultMessage: 'Tenant admin'
});
export const addNewLabel = (): string => intl.formatMessage({
	id: 'label.management.addNew',
	defaultMessage: 'Add item'
});
export const manageItemLabel = (): string => intl.formatMessage({
	id: 'label.management.manageItem',
	defaultMessage: 'Manage item'
});
export const genericItemDescLabel = (): string => intl.formatMessage({
	id: 'label.management.genericItemDesc',
	defaultMessage: 'These are the parameters that you can change.'
});
export const deleteLabel = (): string => intl.formatMessage({
	id: 'label.delete',
	defaultMessage: 'Delete'
});
export const cancelLabel = (): string => intl.formatMessage({
	id: 'label.cancel',
	defaultMessage: 'Cancel'
});
export const undefinedLabel = (): string => intl.formatMessage({
	id: 'label.undefined',
	defaultMessage: 'Undefined'
});
export const authenticationLabel = (): string => intl.formatMessage({
	id: 'label.management.tenant.auth',
	defaultMessage: 'Authentication'
});
export const fqdnLabel = (): string => intl.formatMessage({
	id: 'label.management.tenant.fqdn',
	defaultMessage: 'FQDN'
});
export const nameLabel = (): string => intl.formatMessage({
	id: 'label.management.name',
	defaultMessage: 'Name'
});
export const descLabel = (): string => intl.formatMessage({
	id: 'label.management.desc',
	defaultMessage: 'Description'
});
export const logoLabel = (): string => intl.formatMessage({
	id: 'label.management.room.logo',
	defaultMessage: 'Logo'
});
export const maxActiveVideosLabel = (): string => intl.formatMessage({
	id: 'label.management.room.maxActiveVideos',
	defaultMessage: 'Maximum active videos'
});
export const chatEnabledLabel = (): string => intl.formatMessage({
	id: 'label.management.room.chatEnabled',
	defaultMessage: 'Enable chat'
});
export const raiseHandEnabledLabel = (): string => intl.formatMessage({
	id: 'label.management.room.raiseHandEnabled',
	defaultMessage: 'Enable raise hand'
});
export const reactionsEnabledLabel = (): string => intl.formatMessage({
	id: 'label.management.room.reactionsEnabled',
	defaultMessage: 'Enable reactions'
});
export const filesharingEnabledLabel = (): string => intl.formatMessage({
	id: 'label.management.room.filesharingEnabled',
	defaultMessage: 'Enabled filesharing'
});
export const localRecordingEnabledLabel = (): string => intl.formatMessage({
	id: 'label.management.room.localRecordingEnabled',
	defaultMessage: 'Enable local recording'
});
export const breakoutsEnabledLabel = (): string => intl.formatMessage({
	id: 'label.management.room.breakoutsEnabled',
	defaultMessage: 'Enable breakout rooms'
});
export const ownersLabel = (): string => intl.formatMessage({
	id: 'label.management.room.owners',
	defaultMessage: 'Owners'

});

export const createdAtLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.createdAt',
	defaultMessage: 'Created at'
});
export const updatedAtLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.updatedAt',
	defaultMessage: 'Updated at'
});
export const creatorIdLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.creatorId',
	defaultMessage: 'Creator id'
});
export const allPermissionsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.allPermissions',
	defaultMessage: 'All permissions'
});
export const undefinedTenantLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.undefinedTenant',
	defaultMessage: 'undefined tenant'
});
export const accessLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.access',
	defaultMessage: 'Access'
});
export const gainLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.gain',
	defaultMessage: 'Grant'
});
export const rulesHelpTitleLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpTitle',
	defaultMessage: 'How rules work'
});
export const rulesHelpKindsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpKinds',
	defaultMessage: 'There are two kinds of rule. An Access rule decides who may sign in. A Grant rule decides what someone gets once they are in.'
});
export const rulesHelpStepsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpSteps',
	defaultMessage: 'Allow rules broaden, Block rules narrow. First add Allow rules for the groups of people who should get in, then Block rules for anyone inside those groups who should not.'
});
export const rulesHelpClosesLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpCloses',
	defaultMessage: 'To admit only the people you list, add a Block rule with the comparison "matches anyone". It applies to everyone no other rule mentions, so your Allow rules become the guest list.'
});
export const rulesHelpBlockLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpBlock',
	defaultMessage: 'The most specific matching rule wins. Naming an exact address beats a rule about a group, so you can block a whole provider and still admit one address from it. If two rules are equally specific, Block wins.'
});
export const rulesHelpOpenLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpOpen',
	defaultMessage: 'A tenant is open by default: anyone the login provider offers can sign in unless a Block rule stops them.'
});
export const rulesHelpAdminsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpAdmins',
	defaultMessage: 'Administrators are never refused. You, the other admins and owners of this tenant, and the super admin can always sign in, so a mistake here cannot lock you out of your own settings.'
});
export const rulesHelpGrantLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpGrant',
	defaultMessage: 'A Grant rule gives a matching user a group membership or an admin role. It is applied at every sign in, so a user who starts matching it later still gets it.'
});
export const rulesHelpGrantKeepLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpGrantKeep',
	defaultMessage: 'Grants are only ever added, never taken away. Someone who stops matching a Grant rule, or whose rule you delete, keeps what they were already given until you remove it by hand.'
});
export const rulesHelpGrantAccessLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.rulesHelpGrantAccess',
	defaultMessage: 'Grant rules do not let anyone in. Someone refused by the Access rules never reaches them, so a Grant rule is no substitute for an Allow rule.'
});
export const effectLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.effect',
	defaultMessage: 'Effect'
});
export const blockLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.block',
	defaultMessage: 'Block'
});
export const allowLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.allow',
	defaultMessage: 'Allow'
});
export const containsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.contains',
	defaultMessage: 'contains'
});
export const equalsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.equals',
	defaultMessage: 'equals'
});
export const startswithLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.startswith',
	defaultMessage: 'starts with'
});
export const endswithLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.endswith',
	defaultMessage: 'ends with'
});
export const matchesAnyoneLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.matchesAnyone',
	defaultMessage: 'matches anyone'
});
export const doesNotContainLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.doesNotContain',
	defaultMessage: 'does not contain'
});
export const doesNotEqualLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.doesNotEqual',
	defaultMessage: 'does not equal'
});
export const doesNotStartWithLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.doesNotStartWith',
	defaultMessage: 'does not start with'
});
export const doesNotEndWithLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.doesNotEndWith',
	defaultMessage: 'does not end with'
});
export const actionToRunLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.actionToRun',
	defaultMessage: 'Action to run when condition is satisfied'
});
export const parameterHelpLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.parameterHelp',
	defaultMessage: 'Attribute of the signing in user to test. Other values never match.'
});
export const makeUserGroupMemberLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.makeUserGroupMember',
	defaultMessage: 'Make user group member'
});
export const makeUserTenantOwnerLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.makeUserTenantOwner',
	defaultMessage: 'Make user tenant owner'
});
export const makeUserTenantAdminLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.makeUserTenantAdmin',
	defaultMessage: 'Make user tenant admin'
});
export const makeUserSuperAdminLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.makeUserSuperAdmin',
	defaultMessage: 'Make user super admin'
});
export const roomOptionStateLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.roomOptionState',
	defaultMessage: 'Room option state'
});
export const unmanagedLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.unmanaged',
	defaultMessage: '(unmanaged)'
});
export const configurationLockLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.configurationLock',
	defaultMessage: 'Configuration Lock'
});
export const disableUnmanagedRoomsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.disableUnmanagedRooms',
	defaultMessage: 'Disable unmanaged rooms'
});
export const endToEndEncryptionLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.endToEndEncryption',
	defaultMessage: 'End-to-end encryption'
});
export const endToEndEncryptionTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.endToEndEncryptionTooltip',
	defaultMessage: 'When enabled, media in this tenant\'s rooms is end-to-end encrypted. The lock forces it on so room owners cannot turn it off.'
});
export const roomE2eeUnsupportedLabel = (): string => intl.formatMessage({
	id: 'room.e2eeUnsupported',
	defaultMessage: 'This room requires end-to-end encryption, which your browser does not support. Please use a recent version of Chrome, Edge or Firefox to join.'
});
export const largeRoomMediaOffLabel = (): string => intl.formatMessage({
	id: 'room.largeRoomMediaOff',
	defaultMessage: 'This is a large meeting, so you joined with your microphone and camera off. Turn them on when you want to speak.'
});
export const roomE2eeSecuringLabel = (): string => intl.formatMessage({
	id: 'room.e2eeSecuring',
	defaultMessage: 'Securing this room, encryption not confirmed yet'
});
export const roomE2eeFailedLabel = (): string => intl.formatMessage({
	id: 'room.e2eeFailed',
	defaultMessage: 'This room requires end-to-end encryption, but your browser did not encrypt the media. You have been removed from the room to avoid sending it unprotected.'
});
export const endToEndEncryptedLabel = (): string => intl.formatMessage({
	id: 'room.endToEndEncrypted',
	defaultMessage: 'This room is end-to-end encrypted'
});
export const peerE2eeSecuringLabel = (): string => intl.formatMessage({
	id: 'room.peerE2eeSecuring',
	defaultMessage: 'Securing, waiting for this participant\'s key'
});
export const peerIdentityChangedLabel = (peer: string): string => intl.formatMessage({
	id: 'room.peerIdentityChanged',
	defaultMessage: 'Security warning: the encryption identity of {peer} has changed. This can happen on reconnect, but could also indicate someone intercepting the connection. Verify with them before sharing anything sensitive.'
}, { peer });
export const e2eeRemovalStuckLabel = (): string => intl.formatMessage({
	id: 'room.e2eeRemovalStuck',
	defaultMessage: 'Security warning: the encryption group could not be updated after a participant left, so they may still be able to decrypt this meeting.'
});
export const peerIdentityChangedShortLabel = (): string => intl.formatMessage({
	id: 'room.peerIdentityChangedShort',
	defaultMessage: 'Encryption identity changed, verify this participant'
});
export const roomLockedMgmtLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.roomLocked',
	defaultMessage: 'Room locked'
});
export const raiseHandMgmtLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.raiseHand',
	defaultMessage: 'Raise Hand'
});
export const localRecordingMgmtLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.localRecording',
	defaultMessage: 'Local Recording'
});
export const chatServiceLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.chatService',
	defaultMessage: 'Chat service'
});
export const breakoutRoomsServiceLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.breakoutRoomsService',
	defaultMessage: 'Breakout rooms service'
});
export const filesharingServiceLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.filesharingService',
	defaultMessage: 'Filesharing service'
});
export const trackerHelperTextLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.trackerHelperText',
	defaultMessage: 'If not set, the server configuration will be used'
});
export const ssoIdLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.ssoId',
	defaultMessage: 'ssoId'
});
export const emailHeaderLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.emailHeader',
	defaultMessage: 'email'
});
export const hiddenEmailLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.hiddenEmail',
	defaultMessage: 'Hidden email'
});
export const hiddenNameLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.hiddenName',
	defaultMessage: 'Hidden name'
});
export const avatarLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.avatar',
	defaultMessage: 'avatar'
});
export const emailFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.emailField',
	defaultMessage: 'Email'
});
export const nameFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.nameField',
	defaultMessage: 'Name'
});
export const tenantAdminFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.tenantAdminField',
	defaultMessage: 'tenantAdmin'
});
export const tenantOwnerFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.tenantOwnerField',
	defaultMessage: 'tenantOwner'
});
export const liveNumberLimitLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.liveNumberLimit',
	defaultMessage: 'liveNumberLimit'
});
export const nameCannotBeEmptyLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.nameCannotBeEmpty',
	defaultMessage: 'Name cannot be empty!'
});
export const permissionsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.permissions',
	defaultMessage: 'Permission(s)'
});
export const fqdnFullLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.fqdnFull',
	defaultMessage: 'Fully Qualified Domain Name (FQDN)'
});
export const fqdnFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.fqdn',
	defaultMessage: 'fqdn'
});
export const accessUrlLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.accessUrl',
	defaultMessage: 'Access URL'
});
export const authorizeUrlLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.authorizeUrl',
	defaultMessage: 'Authorize URL'
});
export const profileUrlLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.profileUrl',
	defaultMessage: 'Profile URL'
});
export const redirectUriLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.redirectUri',
	defaultMessage: 'Redirect URI'
});
export const scopeLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.scope',
	defaultMessage: 'Scope'
});
export const scopeDelimiterLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.scopeDelimiter',
	defaultMessage: 'Scope delimiter'
});
export const endSessionEndpointLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.endSessionEndpoint',
	defaultMessage: 'end_session_endpoint (full logout)'
});
export const nameParameterLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.nameParameter',
	defaultMessage: 'Name parameter (name/nickname/...)'
});
export const wellKnownUrlLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.wellKnownUrl',
	defaultMessage: 'Well-known URL'
});
export const updateParamsFromUrlLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.updateParamsFromUrl',
	defaultMessage: 'Update parameters from URL'
});
export const oauthKeyLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.oauthKey',
	defaultMessage: 'Client ID'
});
export const oauthSecretLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.oauthSecret',
	defaultMessage: 'Client Secret'
});
export const accessUrlFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.accessUrlField',
	defaultMessage: 'access_url'
});
export const authorizeUrlFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.authorizeUrlField',
	defaultMessage: 'authorize_url'
});
export const profileUrlFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.profileUrlField',
	defaultMessage: 'profile_url'
});
export const scopeFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.scopeField',
	defaultMessage: 'scope'
});
export const scopeDelimiterFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.scopeDelimiterField',
	defaultMessage: 'scope_delimiter'
});
export const redirectUrlFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.redirectUrlField',
	defaultMessage: 'redirect_url'
});
export const endSessionEndpointFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.endSessionEndpointField',
	defaultMessage: 'end_session_endpoint'
});
export const nameParameterFieldLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.nameParameterField',
	defaultMessage: 'name_parameter'
});
export const useEditToolLabel = (): string => intl.formatMessage({
	id: 'label.drawing.useEditTool',
	defaultMessage: 'Use Edit Tool'
});
export const useMoveToolLabel = (): string => intl.formatMessage({
	id: 'label.drawing.useMoveTool',
	defaultMessage: 'Use Move Tool'
});
export const usePencilBrushToolLabel = (): string => intl.formatMessage({
	id: 'label.drawing.usePencilBrushTool',
	defaultMessage: 'Use Pencil Brush Tool'
});
export const useTextToolLabel = (): string => intl.formatMessage({
	id: 'label.drawing.useTextTool',
	defaultMessage: 'Use Text Tool'
});
export const useEraserToolLabel = (): string => intl.formatMessage({
	id: 'label.drawing.useEraserTool',
	defaultMessage: 'Use Eraser Tool'
});
export const increaseSizeLabel = (): string => intl.formatMessage({
	id: 'label.drawing.increaseSize',
	defaultMessage: 'Increase Size'
});
export const decreaseSizeLabel = (): string => intl.formatMessage({
	id: 'label.drawing.decreaseSize',
	defaultMessage: 'Decrease Size'
});
export const undoLabel = (): string => intl.formatMessage({
	id: 'label.drawing.undo',
	defaultMessage: 'Undo'
});
export const redoLabel = (): string => intl.formatMessage({
	id: 'label.drawing.redo',
	defaultMessage: 'Redo'
});
export const volumeLabel = (): string => intl.formatMessage({
	id: 'label.volume',
	defaultMessage: 'Volume'
});
export const deleteImageLabel = (name: string): string => intl.formatMessage({
	id: 'label.background.deleteImage',
	defaultMessage: 'delete {name}'
}, { name });
export const loginToUseManagementLabel = (): string => intl.formatMessage({
	id: 'label.admin.loginToUseManagement',
	defaultMessage: 'Login to use management functions'
});
export const localAdminLoginLabel = (): string => intl.formatMessage({
	id: 'label.admin.localAdminLogin',
	defaultMessage: 'Local admin login'
});
export const emailAddressLabel = (): string => intl.formatMessage({
	id: 'label.admin.emailAddress',
	defaultMessage: 'Email Address'
});
export const passwordLabel = (): string => intl.formatMessage({
	id: 'label.password',
	defaultMessage: 'Password'
});
export const signInLabel = (): string => intl.formatMessage({
	id: 'label.admin.signIn',
	defaultMessage: 'Sign In'
});
export const tenantLoginLabel = (): string => intl.formatMessage({
	id: 'label.admin.tenantLogin',
	defaultMessage: 'Tenant Login'
});
export const confirmLabel = (): string => intl.formatMessage({
	id: 'label.confirm',
	defaultMessage: 'Confirm'
});
export const asPngLabel = (): string => intl.formatMessage({
	id: 'label.drawing.asPng',
	defaultMessage: 'As PNG'
});
export const asJpegLabel = (): string => intl.formatMessage({
	id: 'label.drawing.asJpeg',
	defaultMessage: 'As JPEG'
});
export const asSvgLabel = (): string => intl.formatMessage({
	id: 'label.drawing.asSvg',
	defaultMessage: 'As SVG'
});
export const colorNameLabel = (color: string): string => intl.formatMessage({
	id: `label.color.${color}`,
	defaultMessage: color
});
export const useColorLabel = (color: string): string => intl.formatMessage({
	id: 'label.drawing.useColor',
	defaultMessage: 'Use {color}'
}, { color: colorNameLabel(color) });
export const disableUnmanagedRoomsTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.disableUnmanagedRoomsTooltip',
	defaultMessage: 'When enabled, users cannot create or join unmanaged (ad-hoc) rooms. Only pre-configured managed rooms will be accessible for this tenant.'
});
export const roomLockedTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.roomLockedTooltip',
	defaultMessage: 'When enabled, new unmanaged rooms start in a locked state. Only the first user to join who is authenticated (logged in via SSO/management) can bypass the lock and admit others from the lobby. All other users, including subsequent authenticated users, will be placed in the lobby.'
});
export const selectButtonLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.selectButton',
	defaultMessage: 'Select'
});
export const userEmailLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.userEmail',
	defaultMessage: 'User email'
});
export const roomOwnersLabel = (): string => intl.formatMessage({
	id: 'label.management.roomOwners',
	defaultMessage: 'Room owners'
});
export const roomUserRolesLabel = (): string => intl.formatMessage({
	id: 'label.management.roomUserRoles',
	defaultMessage: 'Room-User roles'
});
export const hideUserDetailsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.hideUserDetails',
	defaultMessage: 'Hide user details (email, name) from non-admin users'
});

export const mediaNodeRegionsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.mediaNodeRegions',
	defaultMessage: 'Regions'
});

export const limitMediaNodeRegionsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.limitMediaNodeRegions',
	defaultMessage: 'Limit media nodes to specific regions'
});

export const allowedMediaNodeRegionsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.allowedMediaNodeRegions',
	defaultMessage: 'Allowed regions'
});

export const selectAtLeastOneRegionLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.selectAtLeastOneRegion',
	defaultMessage: 'Select at least one region'
});

export const botsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.bots',
	defaultMessage: 'Bots (recorders, streamers, transcribers)'
});

export const botPolicyLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botPolicy',
	defaultMessage: 'Who may join as a bot'
});

export const maxBotJobsPerRoomLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.maxBotJobsPerRoom',
	defaultMessage: 'Bot jobs per room at the same time'
});

export const maxBotJobsPerRoomHelperLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.maxBotJobsPerRoomHelper',
	defaultMessage: '1 to 100, never above the server setting (10 by default). Empty: the server setting.'
});

export const maxBotJobsPerRoomTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.maxBotJobsPerRoomTooltip',
	defaultMessage: 'How many recordings, live streams and transcriptions one room, its breakout rooms included, may run at the same time.'
});

export const botPolicyTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botPolicyTooltip',
	defaultMessage: 'A bot is a headless browser page that records, streams or transcribes a room. Disabled: no bots. Access token only: a bot needs one of the tokens below, from an allowed address, and then also enters locked and meetings-only rooms. All bots: bots without a token are admitted too, like ordinary participants.'
});

export const botPolicyOptionLabel = (policy: string): string => {
	switch (policy) {
		case 'tokenOnly': return intl.formatMessage({ id: 'label.managementservice.botPolicy.tokenOnly', defaultMessage: 'Only bots with an access token' });
		case 'all': return intl.formatMessage({ id: 'label.managementservice.botPolicy.all', defaultMessage: 'All bots' });
		default: return intl.formatMessage({ id: 'label.managementservice.botPolicy.disabled', defaultMessage: 'Disabled' });
	}
};

export const botCredentialsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botCredentials',
	defaultMessage: 'Bot access tokens'
});

export const botCredentialLabelLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botCredentialLabel',
	defaultMessage: 'Label'
});

export const botTokenLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botToken',
	defaultMessage: 'Access token'
});

export const botTokenGenerateLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botTokenGenerate',
	defaultMessage: 'Generate'
});

export const botTokenCopyLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botTokenCopy',
	defaultMessage: 'Copy to clipboard'
});

export const botTokenCopiedLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botTokenCopied',
	defaultMessage: 'Copied'
});

export const botTokenHashLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botTokenHash',
	defaultMessage: 'Stored hash of the token'
});

export const botTokenShownOnceLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botTokenShownOnce',
	defaultMessage: 'Generate a token and copy it into the bot\'s configuration now: only its hash is saved, and the token cannot be shown again. If it is lost, delete this entry and create a new one.'
});

export const allowedIpsLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.allowedIps',
	defaultMessage: 'Allowed IP addresses'
});

export const allowedIpsTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.allowedIpsTooltip',
	defaultMessage: 'Addresses the bot may connect from, one per line. Single addresses or ranges, IPv4 and IPv6:\n203.0.113.7\n10.0.0.0/8\n2001:db8::1\n2001:db8:1::/48\nAll addresses: 0.0.0.0/0 and ::/0'
});

export const allowedIpsInvalidLabel = (entries: string): string => intl.formatMessage({
	id: 'label.managementservice.allowedIpsInvalid',
	defaultMessage: 'Not an IP address or range: {entries}'
}, { entries });

export const enabledLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.enabled',
	defaultMessage: 'Enabled'
});

export const lastUsedAtLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.lastUsedAt',
	defaultMessage: 'Last used'
});

export const neverLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.never',
	defaultMessage: 'Never'
});

export const managePermissionsLabel = (): string => intl.formatMessage({
	id: 'label.managePermissions',
	defaultMessage: 'Manage permissions'
});

export const selectAllLabel = (): string => intl.formatMessage({
	id: 'label.selectAll',
	defaultMessage: 'Select all'
});

export const selectPeersFirstLabel = (): string => intl.formatMessage({
	id: 'label.permissions.selectPeersFirst',
	defaultMessage: 'Select one or more peers to edit their permissions.'
});

export const noOtherPeersLabel = (): string => intl.formatMessage({
	id: 'label.permissions.noOtherPeers',
	defaultMessage: 'No other peers are in the room.'
});

export const loadRoleLabel = (): string => intl.formatMessage({
	id: 'label.permissions.loadRole',
	defaultMessage: 'Load permissions from role'
});

export const cannotGrantPermissionLabel = (): string => intl.formatMessage({
	id: 'label.permissions.cannotGrant',
	defaultMessage: 'You do not have this permission, so you cannot grant or revoke it.'
});

export const applyPermissionsLabel = (count: number): string => intl.formatMessage({
	id: 'label.permissions.apply',
	defaultMessage: 'Apply changes ({count})'
}, { count });

export const pendingChangesLabel = (): string => intl.formatMessage({
	id: 'label.permissions.pendingChanges',
	defaultMessage: 'Pending changes'
});

export const resetDraftLabel = (): string => intl.formatMessage({
	id: 'label.permissions.resetDraft',
	defaultMessage: 'Reset'
});

export const discardChangesLabel = (): string => intl.formatMessage({
	id: 'label.permissions.discardChanges',
	defaultMessage: 'Discard unsaved changes?'
});

export const permissionGrantedLabel = (list: string): string => intl.formatMessage({
	id: 'label.permissions.granted',
	defaultMessage: 'Permission granted: {list}'
}, { list });

export const permissionRevokedLabel = (list: string): string => intl.formatMessage({
	id: 'label.permissions.revoked',
	defaultMessage: 'Permission revoked: {list}'
}, { list });

export const claimRoomNoticeLabel = (): string => intl.formatMessage({
	id: 'label.room.claimNotice',
	defaultMessage: 'Claiming makes you the owner of this room. Its settings take effect when the meeting starts again, after everyone has left. Continue?'
});

export const claimRoomCloseNowNoticeLabel = (): string => intl.formatMessage({
	id: 'label.room.claimCloseNowNotice',
	defaultMessage: 'To apply them now, choose "Claim and close meeting for all". This disconnects everyone, and they can join again right away.'
});

export const claimRoomAndCloseLabel = (): string => intl.formatMessage({
	id: 'label.room.claimAndClose',
	defaultMessage: 'Claim and close meeting for all'
});

export const saveAndCloseMeetingLabel = (): string => intl.formatMessage({
	id: 'label.room.saveAndClose',
	defaultMessage: 'Save and close meeting for all'
});

export const permissionDescriptions: Record<string, () => string> = {
	BYPASS_ROOM_LOCK: () => intl.formatMessage({
		id: 'label.permission.description.BYPASS_ROOM_LOCK',
		defaultMessage: 'Allows the user to enter the room even when the room is locked.'
	}),
	CHANGE_ROOM_LOCK: () => intl.formatMessage({
		id: 'label.permission.description.CHANGE_ROOM_LOCK',
		defaultMessage: 'Allows the user to lock or unlock the room.'
	}),
	PROMOTE_PEER: () => intl.formatMessage({
		id: 'label.permission.description.PROMOTE_PEER',
		defaultMessage: 'Allows the user to admit peers from the lobby into the room.'
	}),
	MODIFY_ROLE: () => intl.formatMessage({
		id: 'label.permission.description.MODIFY_ROLE',
		defaultMessage: 'Allows the user to grant or revoke roles of other peers. (currently not used)'
	}),
	SEND_CHAT: () => intl.formatMessage({
		id: 'label.permission.description.SEND_CHAT',
		defaultMessage: 'Allows the user to send chat messages.'
	}),
	MODERATE_CHAT: () => intl.formatMessage({
		id: 'label.permission.description.MODERATE_CHAT',
		defaultMessage: 'Allows the user to moderate chat and clear chat history.'
	}),
	SHARE_AUDIO: () => intl.formatMessage({
		id: 'label.permission.description.SHARE_AUDIO',
		defaultMessage: 'Allows the user to share their microphone.'
	}),
	SHARE_VIDEO: () => intl.formatMessage({
		id: 'label.permission.description.SHARE_VIDEO',
		defaultMessage: 'Allows the user to share their webcam.'
	}),
	SHARE_SCREEN: () => intl.formatMessage({
		id: 'label.permission.description.SHARE_SCREEN',
		defaultMessage: 'Allows the user to share their screen.'
	}),
	SHARE_EXTRA_VIDEO: () => intl.formatMessage({
		id: 'label.permission.description.SHARE_EXTRA_VIDEO',
		defaultMessage: 'Allows the user to share additional video sources beyond their webcam.'
	}),
	SHARE_FILE: () => intl.formatMessage({
		id: 'label.permission.description.SHARE_FILE',
		defaultMessage: 'Allows the user to share files with other peers in the room.'
	}),
	MODERATE_FILES: () => intl.formatMessage({
		id: 'label.permission.description.MODERATE_FILES',
		defaultMessage: 'Allows the user to moderate shared files and clear file history.'
	}),
	MODERATE_ROOM: () => intl.formatMessage({
		id: 'label.permission.description.MODERATE_ROOM',
		defaultMessage: 'Allows the user to moderate the room: kick peers, mute all, stop video, manage permissions.'
	}),
	LOCAL_RECORD_ROOM: () => intl.formatMessage({
		id: 'label.permission.description.LOCAL_RECORD_ROOM',
		defaultMessage: 'Allows the user to record the meeting locally on their own device.'
	}),
	CREATE_ROOM: () => intl.formatMessage({
		id: 'label.permission.description.CREATE_ROOM',
		defaultMessage: 'Allows the user to create breakout rooms.'
	}),
	CHANGE_ROOM: () => intl.formatMessage({
		id: 'label.permission.description.CHANGE_ROOM',
		defaultMessage: 'Allows the user to join or leave breakout rooms.'
	}),
};

// Meeting / calendar invite labels
export const meetingsLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings',
	defaultMessage: 'Meetings'
});
export const scheduleMeetingLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.schedule',
	defaultMessage: 'Schedule meeting'
});
export const myMeetingsLabel = (): string => intl.formatMessage({
	id: 'label.landing.myMeetings',
	defaultMessage: 'My meetings'
});
export const titleLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.title',
	defaultMessage: 'Title'
});
export const startsAtLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.startsAt',
	defaultMessage: 'Starts at'
});
export const endsAtLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.endsAt',
	defaultMessage: 'Ends at'
});
export const timezoneLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.timezone',
	defaultMessage: 'Timezone'
});
export const localTimeHintLabel = (zone: string, start: string, end: string): string => intl.formatMessage({
	id: 'label.management.meetings.localTimeHint',
	defaultMessage: 'In your timezone ({zone}): {start} to {end}'
}, { zone, start, end });
export const inviteLanguageLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.inviteLanguage',
	defaultMessage: 'Invite language'
});
export const repeatsLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.repeats',
	defaultMessage: 'Repeats'
});
export const showPastMeetingsLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.showPast',
	defaultMessage: 'Show past meetings'
});
export const organizerRoleLabel = (): string => intl.formatMessage({
	id: 'label.meetings.role.organizer',
	defaultMessage: 'Organizer'
});
export const attendeeRoleLabel = (): string => intl.formatMessage({
	id: 'label.meetings.role.attendee',
	defaultMessage: 'Attendee'
});
export const attendeeAlreadyAddedLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.attendeeAlreadyAdded',
	defaultMessage: 'Already added'
});
export const inviteServerNotConfiguredLabel = (): string => intl.formatMessage({
	id: 'label.management.invites.serverNotConfigured',
	defaultMessage: 'Invites are not configured on this server (missing encryption key / RSVP secret). Invitations will not be sent until an administrator configures them.'
});
export const attendeeResolveErrorLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.attendeeResolveError',
	defaultMessage: 'Error resolving user'
});
export const repeatNeverLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.repeat.never',
	defaultMessage: 'Never'
});
export const repeatDailyLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.repeat.daily',
	defaultMessage: 'Daily'
});
export const repeatWeeklyLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.repeat.weekly',
	defaultMessage: 'Weekly'
});
export const repeatMonthlyLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.repeat.monthly',
	defaultMessage: 'Monthly'
});
export const repeatIntervalLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.repeat.interval',
	defaultMessage: 'Every'
});
export const repeatCountLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.repeat.count',
	defaultMessage: 'Number of occurrences'
});
export const attendeesLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.attendees',
	defaultMessage: 'Attendees'
});
export const addAttendeeLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.addAttendee',
	defaultMessage: 'Add attendee'
});
export const partstatAcceptedLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.partstat.accepted',
	defaultMessage: 'Accepted'
});
export const partstatDeclinedLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.partstat.declined',
	defaultMessage: 'Declined'
});
export const partstatTentativeLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.partstat.tentative',
	defaultMessage: 'Tentative'
});
export const partstatNeedsActionLabel = (): string => intl.formatMessage({
	id: 'label.management.meetings.partstat.needsAction',
	defaultMessage: 'Pending'
});
export const inviteEmailConfigLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.inviteEmailConfig',
	defaultMessage: 'Invite email (SMTP/IMAP)'
});
export const testConnectionLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.testConnection',
	defaultMessage: 'Test connection'
});
export const inviteEnabledLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.inviteEnabled',
	defaultMessage: 'Invites enabled'
});
export const organizerAddressLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.organizerAddress',
	defaultMessage: 'Organizer email address'
});
export const organizerNameLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.organizerName',
	defaultMessage: 'Organizer display name'
});
export const smtpHostLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.smtpHost',
	defaultMessage: 'SMTP host'
});
export const smtpPortLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.smtpPort',
	defaultMessage: 'SMTP port'
});
export const smtpSecureLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.smtpSecure',
	defaultMessage: 'SMTP TLS'
});
export const smtpUserLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.smtpUser',
	defaultMessage: 'SMTP user'
});
export const smtpPasswordLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.smtpPassword',
	defaultMessage: 'SMTP password'
});
export const imapHostLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.imapHost',
	defaultMessage: 'IMAP host'
});
export const imapPortLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.imapPort',
	defaultMessage: 'IMAP port'
});
export const imapSecureLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.imapSecure',
	defaultMessage: 'IMAP TLS'
});
export const imapUserLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.imapUser',
	defaultMessage: 'IMAP user'
});
export const imapPasswordLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.imapPassword',
	defaultMessage: 'IMAP password'
});
export const imapOptionalNoteLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.imapOptionalNote',
	defaultMessage: 'IMAP is optional. Provide to track RSVP status.'
});
export const passwordUnchangedLabel = (): string => intl.formatMessage({
	id: 'label.management.tenants.passwordUnchanged',
	defaultMessage: 'Leave blank to keep existing password'
});
export const refreshLabel = (): string => intl.formatMessage({
	id: 'label.generic.refresh',
	defaultMessage: 'Refresh'
});
export const manageMeetingsLabel = (): string => intl.formatMessage({
	id: 'label.meetings.manage',
	defaultMessage: 'Manage meetings'
});
export const noUpcomingMeetingsLabel = (): string => intl.formatMessage({
	id: 'label.meetings.noUpcoming',
	defaultMessage: 'No upcoming meetings'
});
export const upcomingMeetingsLabel = (): string => intl.formatMessage({
	id: 'label.meetings.upcoming',
	defaultMessage: 'Upcoming meetings'
});

// Notification messages used by middlewares / actions when displaying snackbars.
export const lostMediaServerLabel = (): string => intl.formatMessage({
	id: 'label.notification.lostMediaServer',
	defaultMessage: 'Lost connection to media server, reconnecting...'
});

export const noMediaServerLabel = (): string => intl.formatMessage({
	id: 'label.notification.noMediaServer',
	defaultMessage: 'No media server is available for this session. Please leave the room and try again, or contact your administrator.'
});

export const failedToGetDataLabel = (error: string): string => intl.formatMessage({
	id: 'label.notification.failedToGetData',
	defaultMessage: 'Failed to get data: {error}'
}, { error });

export const deleteSuccessfulLabel = (): string => intl.formatMessage({
	id: 'label.notification.deleteSuccessful',
	defaultMessage: 'Delete successful'
});

export const deleteUnsuccessfulLabel = (error: string): string => intl.formatMessage({
	id: 'label.notification.deleteUnsuccessful',
	defaultMessage: 'Delete unsuccessful: {error}'
}, { error });

export const creationSuccessfulLabel = (): string => intl.formatMessage({
	id: 'label.notification.creationSuccessful',
	defaultMessage: 'Creation successful'
});

export const creationUnsuccessfulLabel = (error: string): string => intl.formatMessage({
	id: 'label.notification.creationUnsuccessful',
	defaultMessage: 'Creation unsuccessful: {error}'
}, { error });

export const modificationSuccessfulLabel = (): string => intl.formatMessage({
	id: 'label.notification.modificationSuccessful',
	defaultMessage: 'Modification successful'
});

export const modificationUnsuccessfulLabel = (error: string): string => intl.formatMessage({
	id: 'label.notification.modificationUnsuccessful',
	defaultMessage: 'Modification unsuccessful: {error}'
}, { error });

export const failedToGetUserByEmailLabel = (error: string): string => intl.formatMessage({
	id: 'label.notification.failedToGetUserByEmail',
	defaultMessage: 'Failed to get user by email: {error}'
}, { error });

export const signalingReconnectingLabel = (attempt: number): string => intl.formatMessage({
	id: 'label.notification.signalingReconnecting',
	defaultMessage: 'Connection lost. Reconnecting (attempt {attempt})...'
}, { attempt });

export const noTenantFoundLabel = (): string => intl.formatMessage({
	id: 'label.notification.noTenantFound',
	defaultMessage: 'No tenant found'
});

export const invalidLoginLabel = (): string => intl.formatMessage({
	id: 'label.notification.invalidLogin',
	defaultMessage: 'Invalid login'
});

export const sessionEndedLabel = (): string => intl.formatMessage({
	id: 'label.notification.sessionEnded',
	defaultMessage: 'Your session has ended. Please sign in again.'
});

export const loginTabBlockedLabel = (): string => intl.formatMessage({
	id: 'label.notification.loginTabBlocked',
	defaultMessage: 'The browser blocked the sign in page. Allow pop-ups for this site and try again.'
});

export const meetingsOnlyLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.meetingsOnly',
	defaultMessage: 'Meetings only'
});
export const meetingsOnlyTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.meetingsOnlyTooltip',
	defaultMessage: 'When enabled, only people with the link or token of a meeting scheduled for this room can enter it, the room owner included.'
});
export const meetingTokenLabel = (): string => intl.formatMessage({
	id: 'label.meetingToken',
	defaultMessage: 'Meeting token'
});
export const meetingTokenRequiredLabel = (): string => intl.formatMessage({
	id: 'room.meetingTokenRequired',
	defaultMessage: 'This room only admits scheduled meetings. Enter the meeting token from your invitation.'
});
export const meetingTokenInvalidLabel = (): string => intl.formatMessage({
	id: 'room.meetingTokenInvalid',
	defaultMessage: 'This meeting token is not valid for this room. Check the invitation link or the token.'
});

export const meetingTokenEarlyLabel = (start: string): string => intl.formatMessage({
	id: 'room.meetingTokenEarly',
	defaultMessage: 'This meeting has not started yet. It starts at {start}.'
}, { start });

export const meetingTokenOverLabel = (end: string): string => intl.formatMessage({
	id: 'room.meetingTokenOver',
	defaultMessage: 'This meeting is over. It ended at {end}.'
}, { end });

export const botJobStartRecorderLabel = (): string => intl.formatMessage({
	id: 'room.botJobStartRecorder',
	defaultMessage: 'Start server recording'
});

export const botJobStartStreamerLabel = (): string => intl.formatMessage({
	id: 'room.botJobStartStreamer',
	defaultMessage: 'Start live stream'
});

export const botJobStartTranscriberLabel = (): string => intl.formatMessage({
	id: 'room.botJobStartTranscriber',
	defaultMessage: 'Start server transcription'
});

export const botJobStopRecorderLabel = (): string => intl.formatMessage({
	id: 'room.botJobStopRecorder',
	defaultMessage: 'Stop server recording'
});

export const botJobStopStreamerLabel = (): string => intl.formatMessage({
	id: 'room.botJobStopStreamer',
	defaultMessage: 'Stop live stream'
});

export const botJobStopTranscriberLabel = (): string => intl.formatMessage({
	id: 'room.botJobStopTranscriber',
	defaultMessage: 'Stop server transcription'
});

export const botJobConfirmRecorderLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobConfirmRecorder',
	defaultMessage: '{name} will join this room and record everything that is said and shown. Continue?'
}, { name });

export const botJobConfirmStreamerLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobConfirmStreamer',
	defaultMessage: '{name} will join this room and stream everything that is said and shown. Continue?'
}, { name });

export const botJobConfirmTranscriberLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobConfirmTranscriber',
	defaultMessage: '{name} will join this room and transcribe everything that is said. Continue?'
}, { name });

export const botJobConfirmMoreRecorderLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobConfirmMoreRecorder',
	defaultMessage: '{name} is already in this room, and will also record everything that is said and shown. Continue?'
}, { name });

export const botJobConfirmMoreStreamerLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobConfirmMoreStreamer',
	defaultMessage: '{name} is already in this room, and will also stream everything that is said and shown. Continue?'
}, { name });

export const botJobConfirmMoreTranscriberLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobConfirmMoreTranscriber',
	defaultMessage: '{name} is already in this room, and will also transcribe everything that is said. Continue?'
}, { name });

export const botJobE2eeNoticeLabel = (): string => intl.formatMessage({
	id: 'room.botJobE2eeNotice',
	defaultMessage: 'This room is end-to-end encrypted. The bot takes part in the encryption, so its provider will be able to see and hear the meeting.'
});

export const botJobProviderLabel = (): string => intl.formatMessage({
	id: 'room.botJobProvider',
	defaultMessage: 'Provider'
});

export const botJobRunningRecorderLabel = (): string => intl.formatMessage({
	id: 'room.botJobRunningRecorder',
	defaultMessage: 'This meeting is being recorded'
});

export const botJobRunningStreamerLabel = (): string => intl.formatMessage({
	id: 'room.botJobRunningStreamer',
	defaultMessage: 'This meeting is being streamed live'
});

export const botJobRunningTranscriberLabel = (): string => intl.formatMessage({
	id: 'room.botJobRunningTranscriber',
	defaultMessage: 'This meeting is being transcribed'
});

export const botJobInterruptedLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobInterrupted',
	defaultMessage: '{name} lost its connection and is expected back'
}, { name });

export const botJobStateStartingLabel = (): string => intl.formatMessage({
	id: 'room.botJobStateStarting',
	defaultMessage: 'starting'
});

export const botJobStateJoinedLabel = (): string => intl.formatMessage({
	id: 'room.botJobStateJoined',
	defaultMessage: 'preparing'
});

export const botJobStateRunningLabel = (): string => intl.formatMessage({
	id: 'room.botJobStateRunning',
	defaultMessage: 'running'
});

export const botJobStateStoppingLabel = (): string => intl.formatMessage({
	id: 'room.botJobStateStopping',
	defaultMessage: 'stopping'
});

export const botJobStateInterruptedLabel = (): string => intl.formatMessage({
	id: 'room.botJobStateInterrupted',
	defaultMessage: 'reconnecting'
});

export const botJobStopLabel = (): string => intl.formatMessage({
	id: 'room.botJobStop',
	defaultMessage: 'Stop'
});

export const botJobStopTitleLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobStopTitle',
	defaultMessage: 'Stop {name}'
}, { name });

export const botJobStopConfirmLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobStopConfirm',
	defaultMessage: '{name} will be asked to finish its work and leave. Continue?'
}, { name });

export const botJobFailedLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobFailed',
	defaultMessage: '{name} has stopped unexpectedly'
}, { name });

export const botJobBusyLabel = (name: string): string => intl.formatMessage({
	id: 'room.botJobBusy',
	defaultMessage: '{name} is busy. Try again later.'
}, { name });

export const botJobLimitLabel = (limit: number): string => intl.formatMessage({
	id: 'room.botJobLimit',
	defaultMessage: 'This room has reached its limit of recordings, streams and transcriptions running at the same time ({limit}).'
}, { limit });

export const botJobStartFailedLabel = (): string => intl.formatMessage({
	id: 'room.botJobStartFailed',
	defaultMessage: 'The bot could not be started'
});

export const botJobStopFailedLabel = (): string => intl.formatMessage({
	id: 'room.botJobStopFailed',
	defaultMessage: 'The bot could not be stopped'
});

export const botProvidersLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botProviders',
	defaultMessage: 'Bot providers'
});

export const botJobTypeLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botJobType',
	defaultMessage: 'Job types'
});

export const botJobTypeNoneLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botJobTypeNone',
	defaultMessage: 'None (access token only)'
});

export const botJobTypeRecorderLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botJobTypeRecorder',
	defaultMessage: 'Recording'
});

export const botJobTypeStreamerLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botJobTypeStreamer',
	defaultMessage: 'Streaming'
});

export const botJobTypeTranscriberLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botJobTypeTranscriber',
	defaultMessage: 'Transcription'
});

export const botApiUrlLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botApiUrl',
	defaultMessage: 'Provider API URL'
});

export const botApiUrlTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botApiUrlTooltip',
	defaultMessage: 'The https address of the provider service, as given by the provider. Moderators can then start and stop the ticked kinds of job from the room; one bot of the provider does all of them in a session. Leave the job types, this address and the key empty for a bot that is started by hand.'
});

export const botApiSecretLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botApiSecret',
	defaultMessage: 'Provider API key'
});

export const botApiSecretKeepLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botApiSecretKeep',
	defaultMessage: 'A key is stored. Leave empty to keep it.'
});

export const botProviderIncompleteLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.botProviderIncomplete',
	defaultMessage: 'A provider needs at least one job type, an https API URL and an API key'
});

export const botJobLoginToRecordLabel = (): string => intl.formatMessage({
	id: 'room.botJobLoginToRecord',
	defaultMessage: 'Log in to record'
});

export const botJobDeliveryNoticeRecorderLabel = (): string => intl.formatMessage({
	id: 'room.botJobDeliveryNoticeRecorder',
	defaultMessage: 'When it is ready, the recording is sent by email to the owners of this room and to you.'
});

export const botJobDeliveryNoticeStreamerLabel = (): string => intl.formatMessage({
	id: 'room.botJobDeliveryNoticeStreamer',
	defaultMessage: 'The stream goes to the destination configured for it.'
});

export const botJobDeliveryNoticeTranscriberLabel = (): string => intl.formatMessage({
	id: 'room.botJobDeliveryNoticeTranscriber',
	defaultMessage: 'When it is ready, the transcript is sent by email to the owners of this room and to you.'
});

export const tenantLocaleLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.tenantLocale',
	defaultMessage: 'Language of emails'
});

export const tenantLocaleNoneLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.tenantLocaleNone',
	defaultMessage: 'Not set (English)'
});

export const tenantLocaleTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.tenantLocaleTooltip',
	defaultMessage: 'The language of the emails this tenant sends, such as the notice that a recording is ready, and the language a new meeting invitation starts with. Empty means English.'
});

export const moderatorLabel = (): string => intl.formatMessage({
	id: 'room.moderator',
	defaultMessage: 'Moderator'
});

export const signedInLabel = (): string => intl.formatMessage({
	id: 'room.signedIn',
	defaultMessage: 'Signed in. The display name can differ from the account name.'
});

export const signedInAsLabel = (accountName: string): string => intl.formatMessage({
	id: 'room.signedInAs',
	defaultMessage: 'Signed in as {accountName}'
}, { accountName });

export const youAreModeratorLabel = (): string => intl.formatMessage({
	id: 'room.youAreModerator',
	defaultMessage: 'You are now the moderator'
});

export const peerIsModeratorLabel = (displayName: string): string => intl.formatMessage({
	id: 'room.peerIsModerator',
	defaultMessage: '{displayName} is now the moderator'
}, { displayName });

export const sipSignInTitleLabel = (): string => intl.formatMessage({
	id: 'sipSignIn.title',
	defaultMessage: 'Log in for the room system'
});

export const sipSignInExplanationLabel = (name: string, room: string): string => intl.formatMessage({
	id: 'sipSignIn.explanation',
	defaultMessage: 'The room system {name} in the room {room} will be in the meeting with your rights until the call ends.'
}, { name, room });

export const sipSignInNotAvailableLabel = (): string => intl.formatMessage({
	id: 'sipSignIn.notAvailable',
	defaultMessage: 'Logging in for a room system is not available here.'
});

export const sipSignInNotFoundLabel = (): string => intl.formatMessage({
	id: 'sipSignIn.notFound',
	defaultMessage: 'This room system call was not found or has already ended.'
});

export const sipSignInLoggedInAsLabel = (name: string): string => intl.formatMessage({
	id: 'sipSignIn.loggedInAs',
	defaultMessage: 'Logged in as {name}.'
}, { name });

export const sipSignInContinueLabel = (): string => intl.formatMessage({
	id: 'sipSignIn.continue',
	defaultMessage: 'Continue'
});

export const sipSignInHandingOverLabel = (): string => intl.formatMessage({
	id: 'sipSignIn.handingOver',
	defaultMessage: 'Signing in the room system...'
});

export const sipSignOutTitleLabel = (): string => intl.formatMessage({
	id: 'sipSignOut.title',
	defaultMessage: 'Logging out...'
});

export const sipSignOutDoneLabel = (): string => intl.formatMessage({
	id: 'sipSignOut.done',
	defaultMessage: 'You are logged out. You can close this tab.'
});

export const meetingTimeLimitWarningLabel = (): string => intl.formatMessage({
	id: 'room.timeLimitWarning',
	defaultMessage: 'This meeting will end within 1 minute because of its time limit'
});

export const meetingTimeLimitReachedLabel = (): string => intl.formatMessage({
	id: 'room.timeLimitReached',
	defaultMessage: 'The meeting ended because it reached its time limit'
});

export const meetingTimeLimitInfoLabel = (minutes: number, endsAt: number): string => intl.formatMessage({
	id: 'room.timeLimitInfo',
	defaultMessage: 'Time limit: {minutes} min. The meeting ends at {end}.'
}, { minutes, end: intl.formatTime(endsAt, { timeStyle: 'short' }) });

export const meetingTimeLimitMgmtLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.meetingTimeLimit',
	defaultMessage: 'Meeting time limit (minutes)'
});

export const meetingTimeLimitMgmtTooltipLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.meetingTimeLimitTooltip',
	defaultMessage: 'Longest meeting in an unmanaged room, counted from when the room opens. When the time is up, the meeting ends for everyone; participants are warned one minute before. 0: no limit. Empty: the room server setting. At most 1440 minutes (24 hours). A signed-in participant removes the limit for that meeting.'
});

export const guestLabel = (): string => intl.formatMessage({
	id: 'label.guest',
	defaultMessage: 'Guest'
});

export const attendanceListsLabel = (): string => intl.formatMessage({
	id: 'attendance.lists',
	defaultMessage: 'Attendance lists'
});

export const attendanceNoticeLabel = (days: number): string => intl.formatMessage({
	id: 'attendance.notice',
	defaultMessage: 'An attendance list is kept for this meeting. The room owners and administrators can see your name, when you joined and left, and, if you are signed in, your account name and email address. The list is deleted after {days, plural, one {# day} other {# days}}.'
}, { days });

export const attendanceKeptLabel = (days: number): string => intl.formatMessage({
	id: 'attendance.kept',
	defaultMessage: 'An attendance list is kept for this meeting. It is deleted after {days, plural, one {# day} other {# days}}.'
}, { days });

export const attendanceRoomSettingLabel = (): string => intl.formatMessage({
	id: 'attendance.roomSetting',
	defaultMessage: 'Keep attendance lists'
});

export const attendanceRoomSettingTooltipLabel = (): string => intl.formatMessage({
	id: 'attendance.roomSettingTooltip',
	defaultMessage: 'Records who was in each meeting of this room, and when. Participants are told when they join.'
});

export const fromNextMeetingLabel = (): string => intl.formatMessage({
	id: 'label.managementservice.fromNextMeeting',
	defaultMessage: 'From the next meeting'
});

export const attendanceTenantSettingTooltipLabel = (): string => intl.formatMessage({
	id: 'attendance.tenantSettingTooltip',
	defaultMessage: 'Room owners can turn on attendance lists for their rooms. A list is deleted after the number of days set here (1 to 365). A change applies to new lists.'
});

export const attendanceDaysLabel = (): string => intl.formatMessage({
	id: 'attendance.days',
	defaultMessage: 'Days until deletion'
});

export const attendancePeopleLabel = (): string => intl.formatMessage({
	id: 'attendance.people',
	defaultMessage: 'People'
});

export const attendanceNameLabel = (): string => intl.formatMessage({
	id: 'attendance.name',
	defaultMessage: 'Display name'
});

export const attendanceAccountNameLabel = (): string => intl.formatMessage({
	id: 'attendance.accountName',
	defaultMessage: 'Account name'
});

export const attendanceJoinedLabel = (): string => intl.formatMessage({
	id: 'attendance.joined',
	defaultMessage: 'Joined'
});

export const attendanceLeftLabel = (): string => intl.formatMessage({
	id: 'attendance.left',
	defaultMessage: 'Left'
});

export const attendanceMinutesLabel = (): string => intl.formatMessage({
	id: 'attendance.minutes',
	defaultMessage: 'Minutes'
});

export const attendancePresentLabel = (): string => intl.formatMessage({
	id: 'attendance.present',
	defaultMessage: 'In the meeting'
});

export const attendanceTotalLabel = (): string => intl.formatMessage({
	id: 'attendance.total',
	defaultMessage: 'Total time'
});

export const attendanceDownloadLabel = (): string => intl.formatMessage({
	id: 'attendance.download',
	defaultMessage: 'Download CSV'
});

export const attendanceDownloadExcelLabel = (): string => intl.formatMessage({
	id: 'attendance.downloadExcel',
	defaultMessage: 'Download Excel'
});

export const attendanceDeletedOnLabel = (at: number): string => intl.formatMessage({
	id: 'attendance.deletedOn',
	defaultMessage: 'This list is deleted on {date}.'
}, { date: intl.formatDate(at, { dateStyle: 'medium' }) });
