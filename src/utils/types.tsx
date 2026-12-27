import { ThemeOptions } from '@mui/material';
import { ClientMonitorConfig } from '@observertc/client-monitor-js';
import type { PersonSegmenter } from './effectbackground/personSegmenter';

export const defaultEdumeetConfig: EdumeetConfig = {
	showRoomNameInTitle: true,
	qrCodeEnabled: false,
	myRoomsTabEnabled: true,
	myMeetingsTabEnabled: true,
	countdownTimerEnabled: false,
	infoTooltipEnabled: false,
	infoTooltipText: '',
	infoTooltipLink: '',
	infoTooltipDesc: '',
	managementUrl: undefined,
	loginImageURL: '',
	p2penabled: false,
	loginEnabled: false,
	sipGatewayUrl: undefined,
	developmentPort: 8443,
	productionPort: 443,
	serverHostname: undefined,
	askForMediaOnJoin: true,
	largeRoomThreshold: 50,
	groupAudioOnly: true,
	hideNonVideo: false,
	hideSelfView: false,
	resolution: 'medium',
	frameRate: 30,
	screenSharingResolution: 'veryhigh',
	screenSharingFrameRate: 5,
	aspectRatio: 1.7778, // 16:9
	simulcast: true,
	simulcastSharing: false,
	autoGainControl: true,
	echoCancellation: true,
	noiseSuppression: true,
	noiseThreshold: -60,
	sampleRate: 48000,
	channelCount: 1,
	sampleSize: 16,
	opusStereo: false,
	opusDtx: true,
	opusFec: true,
	opusPtime: 20,
	opusMaxPlaybackRate: 48000,
	audioPreset: 'conference',
	audioPresets: {
		conference: {
			'name': 'Conference audio',
			'autoGainControl': true,
			'echoCancellation': true,
			'noiseSuppression': true,
			'noiseThreshold': -60,
			'sampleRate': 48000,
			'channelCount': 1,
			'sampleSize': 16,
			'opusStereo': false,
			'opusDtx': true,
			'opusFec': true,
			'opusPtime': 20,
			'opusMaxPlaybackRate': 48000
		},
		hifi: {
			'name': 'HiFi streaming',
			'autoGainControl': false,
			'echoCancellation': false,
			'noiseSuppression': false,
			'noiseThreshold': -60,
			'sampleRate': 48000,
			'channelCount': 2,
			'sampleSize': 16,
			'opusStereo': true,
			'opusDtx': false,
			'opusFec': true,
			'opusPtime': 60,
			'opusMaxPlaybackRate': 48000
		}
	},
	buttonControlBar: true,
	notificationSounds: {
		'chatMessage': {
			'play': '/sounds/notify-chat.mp3'
		},
		'raisedHand': {
			'play': '/sounds/notify-hand.mp3'
		},
		'finishedCountdownTimer': {
			'play': '/sounds/notify-countdowntimer.mp3'
		},
		'reactionThumbup': {
			'play': '/sounds/notify-thumbup.mp3',
		},
		'reactionClap': {
			'play': '/sounds/notify-clap.mp3',
		},
		'reactionParty': {
			'play': '/sounds/notify-party.mp3',
		},
		'reactionLaugh': {
			'play': '/sounds/notify-laugh.mp3',
		},
		'default': {
			'debounce': 5000,
			'play': '/sounds/notify.mp3'
		}
	},
	reactionsSoundEnabled: false,
	title: 'edumeet',
	randomizeOnBlank: true,
	keepRoomNameOnLeave: true,
	transcriptionEnabled: false,
	theme: {
		background: 'linear-gradient(135deg, rgba(1,42,74,1) 0%, rgba(1,58,99,1) 50%, rgba(1,73,124,1) 100%)',
		appBarColor: 'rgba(0, 0, 0, 0.4)',
		appBarTextColor: 'rgba(255, 255, 255, 1.0)',
		appBarIconColor: 'rgba(255, 255, 255, 1.0)',
		appBarFloating: true,
		precallTitleColor: 'rgba(255, 255, 255, 1.0)',
		precallTitleTextColor: 'rgba(0, 0, 0, 1.0)',
		precallTitleIconColor: 'rgba(0, 0, 0, 1.0)',
		logo: 'images/logo.edumeet.svg',
		activeSpeakerBorder: '1px solid rgba(255, 255, 255, 1.0)',
		videoBackroundColor: 'rgba(49, 49, 49, 0.9)',
		videoAvatarImage: 'images/buddy.svg',
		roundedness: 10,
		sideContentItemColor: 'rgba(255, 255, 255, 0.4)',
		sideContentItemDarkColor: 'rgba(150, 150, 150, 0.4)',
		sideContainerBackgroundColor: 'rgba(255, 255, 255, 0.7)',
	},
	reduxLoggingEnabled: false,
	obfuscateDisplayName: false,
	connectivityCheckEnabled: true,
	clientMonitor: {
		collectingPeriodInMs: 5000,
		// 0 collects stats locally for the quality window and badges without sending
		// samples to the media node; a deployment that stores them sets a positive
		// multiple of collectingPeriodInMs.
		samplingPeriodInMs: 0,
		watchTabVisibility: true,
	},
	imprintUrl: '',
	privacyUrl: '',
	reactionsTimeout: 10000,
	browserWarnings: [],
	knownRegions: [],
};

export interface EdumeetConfig {
	qrCodeEnabled: boolean;
	showRoomNameInTitle: boolean;
	myRoomsTabEnabled: boolean,
	myMeetingsTabEnabled: boolean,
	countdownTimerEnabled: boolean,
	infoTooltipEnabled: boolean;
	infoTooltipText?: string;
	infoTooltipLink?: string;
	infoTooltipDesc?: string;
	managementUrl?: string;
	loginImageURL?: string;
	p2penabled: boolean;
	loginEnabled: boolean;
	sipGatewayUrl?: string;
	developmentPort: number;
	productionPort: number;
	serverHostname?: string;
	askForMediaOnJoin: boolean;
	largeRoomThreshold: number;
	groupAudioOnly: boolean;
	hideNonVideo: boolean;
	hideSelfView: boolean;
	resolution: Resolution;
	frameRate: number;
	screenSharingResolution: Resolution;
	screenSharingFrameRate: number;
	aspectRatio: number;
	simulcast: boolean;
	simulcastSharing: boolean;
	autoGainControl: boolean;
	echoCancellation: boolean;
	noiseSuppression: boolean;
	noiseThreshold: number;
	sampleRate: number;
	channelCount: number;
	sampleSize: number;
	opusStereo: boolean;
	opusDtx: boolean;
	opusFec: boolean;
	opusPtime: number;
	opusMaxPlaybackRate: number;
	audioPreset: string;
	audioPresets: Record<string, AudioPreset>;
	buttonControlBar: boolean;
	notificationSounds: Record<NotificationType, NotificationSound>;
	reactionsSoundEnabled: boolean;
	title: string;
	randomizeOnBlank: boolean;
	keepRoomNameOnLeave: boolean;
	transcriptionEnabled: boolean;
	theme: ThemeOptions;
	reduxLoggingEnabled: boolean;

	/** When true, the display name is masked in the client monitoring attachments. The UI is unaffected. */
	obfuscateDisplayName: boolean;

	/** Show the top bar connectivity indicator and the participant list connection check. */
	connectivityCheckEnabled: boolean;
	clientMonitor?: ClientMonitorConfig;
	imprintUrl: string;
	privacyUrl: string;
	reactionsTimeout: number;
	browserWarnings: BrowserWarning[];
	knownRegions: string[];
}

export interface BrowserWarning {
	browser: string;
	message: string;
	variant?: 'default' | 'error' | 'success' | 'warning' | 'info';
}

export interface HTMLMediaElementWithSink extends HTMLMediaElement {
	// eslint-disable-next-line no-unused-vars
	setSinkId(deviceId: string): Promise<void>
}

export type Resolution = 'low' | 'medium' | 'high' | 'veryhigh' | 'ultra';

export interface SimulcastProfile {
	scaleResolutionDownBy?: number;
	scalabilityMode?: string;
	maxBitrate: number;
}

export interface AudioPreset {
	name: string;
	autoGainControl: boolean;
	echoCancellation: boolean;
	noiseSuppression: boolean;
	noiseThreshold: number;
	sampleRate: number;
	channelCount: number;
	sampleSize: number;
	opusStereo: boolean;
	opusDtx: boolean;
	opusFec: boolean;
	opusPtime: number;
	opusMaxPlaybackRate: number;
}

export type NotificationType = 'default' | 'chatMessage' | 'raisedHand' | 'finishedCountdownTimer' | 'reactionThumbup' | 'reactionClap' | 'reactionParty' | 'reactionLaugh';

export interface NotificationSound {
	play: string;
	debounce?: number;
}

export interface ChatMessage {
	peerId: string;
	sessionId: string;
	displayName?: string;
	timestamp?: number;
	text?: string;
}

export const MAX_DISPLAY_NAME_LENGTH = 128;
export const MAX_CHAT_MESSAGE_LENGTH = 10000;
export const MAX_BREAKOUT_ROOM_NAME_LENGTH = 128;

export interface DirectChatMessage {
	peerId: string;
	to: string;
	displayName?: string;
	timestamp?: number;
	text?: string;
}

export interface FilesharingFile {
	peerId: string;
	sessionId: string;
	displayName?: string;
	timestamp?: number;
	magnetURI: string;
	started?: boolean;
}

export interface SocketMessage {
	method: string; // TODO: define inbound notification method strings
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	data?: any; // TODO: define inbound notification data
}

export type InboundNotification = (
	// eslint-disable-next-line no-unused-vars
	notification: SocketMessage
) => void;

export type InboundRequest = (
	// eslint-disable-next-line no-unused-vars
	request: SocketMessage,
	// eslint-disable-next-line no-unused-vars, @typescript-eslint/no-explicit-any
	respond: (response: any) => void,
	// eslint-disable-next-line no-unused-vars, @typescript-eslint/no-explicit-any
	reject: (error: any) => void
) => void;

export type ProducerSource = 'mic' | 'webcam' | 'screen' | 'screenaudio' | 'extravideo' | 'extraaudio';

// Values of data-edumeet-control: a public contract for room connectors and other automation,
// documented in the edumeet repository. Keep a name when its control is redesigned.
export type AutomationControl =
	'room-name' | 'name' | 'meeting-token' | 'meeting-closed' | 'join' |
	'mic' | 'webcam' | 'screenshare' | 'raisehand' | 'reactions' | 'participants' | 'chat' |
	'fullscreen' | 'new-window' |
	'leave' | 'leave-confirm' | 'leave-cancel' |
	'chat-input' | 'chat-send';

export type MediaState = 'unsupported' | 'off' | 'on' | 'muted';

export type ButtonSize = 'small' | 'medium' | 'large';
export type ButtonColor = 'inherit' | 'error' | 'primary' | 'secondary' | 'default' | 'success' | 'info' | 'warning';

export interface RTCStatsOptions {
	url: string;
	useLegacy: boolean;
	obfuscate: boolean;
	wsPingIntervalMs: number;
	pollIntervalMs: number;
	sendSDP: boolean;
}

export interface RTCStatsMetaData {
	applicationName: string;
	confName: string;
	confID: string;
	meetingUniqueId: string;
	endpointId: string;
	deviceId: string;
	displayName: string;
}

export interface Dimensions {
	width: number,
	height: number
}

export interface BackgroundEffectPipeline {
	render: () => void | Promise<void>;
	cleanup: () => void;
}

export const BackgroundType = {
	NONE: 'none',
	BLUR: 'blur',
	IMAGE: 'image'
} as const;

export type BackgroundType = typeof BackgroundType[keyof typeof BackgroundType];

export type BackgroundConfig = {
	type: BackgroundType;
	url?: string;
};

export interface BackgroundPipelineOptions {
	source: {
		element: HTMLVideoElement,
		dimensions: Dimensions
	},
	canvas: HTMLCanvasElement,
	segmenter: PersonSegmenter,
	backgroundConfig?: BackgroundConfig,
	backgroundImage?: HTMLImageElement
}

export type Tenant = {
	id: number,
	name: string,
	description: string,
	hideUserDetails?: boolean,
	allowedMediaNodeRegions?: string[] | null,
	botPolicy?: BotPolicy | null,
	locale?: string | null,
	maxBotJobsPerRoom?: number | string | null,
};
export type TenantOptionTypes = Array<Tenant>

export type BotPolicy = 'disabled' | 'tokenOnly' | 'all';
export const botPolicies: BotPolicy[] = [ 'disabled', 'tokenOnly', 'all' ];

export type TenantBotCredential = {
	id: number,
	tenantId: number,
	label: string,
	allowedIps: string[],
	enabled?: boolean | number | null,
	createdAt?: number | string | null,
	lastUsedAt?: number | string | null,
	jobTypes?: ('recorder' | 'streamer' | 'transcriber')[] | null,
	apiUrl?: string | null,
	hasApiSecret?: boolean,
};

export type TenantFQDN = {
	id: number,
	tenantId: number,
	description: string,
	fqdn: string
};

export type TenantOAuth = {
	id: number,
	tenantId: number,
	access_url: string,
	authorize_url: string,
	profile_url: string,
	redirect_uri: string,
	scope: string,
	scope_delimiter: string,
};

export type User = {
	id: number,
	ssoId: string,
	tenantId: number,
	email: string,
	name: string,
	avatar: string,
	roles: [],
	tenantAdmin: boolean,
	tenantOwner: boolean
};
export type UserTypes = Array<User>;

export type Roles = {
	id: number,
	name: string,
	description: string,
	tenantId: number
	permissions: Array<Permissions>
};

export type RoleOptionTypes = Array<Roles>

export type GroupRoles = {
	id: number,
	groupId: number,
	role: Roles,
	roleId: number,
	roomId: number
};

export type UsersRoles = {
	id: number,
	userId: number,
	role: Roles,
	roleId: number,
	roomId: number
};

export type RoomOwners = {
	id: number,
	roomId: number,
	userId: number,
};
export type TenantOwners = {
	id: number,
	tenantId: number,
	userId: number,
};

export type TenantAdmins = {
	id: number,
	tenantId: number,
	userId: number,
};

export type Permissions = {
	id: number,
	name: string,
	description: string,
};

export type RolePermissions = {
	id: number,
	permission: Permissions
	permissionId: number,
	roleId: number,
};

export type Room = {
	id?: number,
	name?: string,
	description: string,
	createdAt?: string,
	updatedAt?: string,
	creatorId?: string,
	defaultRoleId?: number | string,
	tenantId?: number | null,
	logo: string | null,
	background: string | null,
	maxActiveVideos: number,
	locked: boolean,
	chatEnabled: boolean,
	raiseHandEnabled: boolean,
	reactionsEnabled: boolean,
	filesharingEnabled: boolean,
	groupRoles?: Array<Roles>,
	localRecordingEnabled: boolean,
	owners?: Array<RoomOwners>,
	breakoutsEnabled: boolean,
	endToEndEncryption?: boolean,
	meetingsOnly?: boolean,
	attendanceEnabled?: boolean,
};

export type AttendancePerson = {
	name: string,
	guest: boolean,
	accountName: string | null,
	email: string | null,
	stays: Array<{ joinedAt: number, leftAt: number | null }>,
	seconds: number,
};

export type AttendanceList = {
	id: number,
	roomId: number,
	title: string | null,
	startedAt: number,
	endedAt: number | null,
	expiresAt: number,
	peopleCount: number,
	people?: AttendancePerson[],
};

export type Groups = {
	id: number,
	name: string,
	description: string,
	tenantId: number
};

export type GroupUsers = {
	id: number,
	groupId: number,
	userId: number
};
export type Rule = {
	id: number,
	name?: string,
	tenantId?: number | null,
	parameter: string,
	method: string,
	negate: boolean,
	value: string,
	action: string,
	type: string,
	// only meaningful when action is 'groupUsers', where it holds the group id
	accessId?: string,
}
export type Meeting = {
	id?: number,
	roomId: number,
	tenantId?: number,
	organizerId?: number,
	title: string,
	description?: string,
	startsAt: number,
	endsAt: number,
	timezone: string,
	locale: string,
	uid?: string,
	meetingToken?: string,
	sequence?: number,
	status?: 'CONFIRMED' | 'CANCELLED',
	rrule?: string,
	recurrenceEnd?: number,
	recurrenceCount?: number,
	createdAt?: number,
	updatedAt?: number,
	room?: Room,
	attendees?: Array<MeetingAttendee>,
};

export type MeetingPartstat = 'NEEDS-ACTION' | 'ACCEPTED' | 'DECLINED' | 'TENTATIVE';

export type MeetingAttendee = {
	id?: number,
	meetingId: number,
	userId?: number,
	email: string,
	name?: string,
	partstat?: MeetingPartstat,
	lastNotifiedSequence?: number,
	replyDtstamp?: number | null,
	replySequence?: number | null,
	createdAt?: number,
	updatedAt?: number,
};

export type MeetingOccurrenceRsvp = {
	id?: number,
	meetingAttendeeId: number,
	recurrenceId: number,
	partstat?: MeetingPartstat,
	replyDtstamp?: number | null,
	replySequence?: number | null,
	createdAt?: number,
	updatedAt?: number,
};

export type TenantInviteConfig = {
	id?: number,
	tenantId?: number,
	enabled: boolean,
	organizerAddress: string,
	organizerName?: string,
	smtpHost: string,
	smtpPort: number,
	smtpSecure: boolean,
	smtpUser: string,
	smtpPass?: string,
	imapHost?: string,
	imapPort?: number,
	imapSecure?: boolean,
	imapUser?: string,
	imapPass?: string,
	createdAt?: number,
	updatedAt?: number,
};

export type Default = {
	id: number,
	tenantId: string, // number,
	numberLimit: string, // number,
	liveNumberLimit: string, // number,
	userManagedRoomNumberLimit: string, // number,
	managerManagedRoomNumberLimit: string, // number,
	disableUnmanaged: boolean | undefined,
	disableUnmanagedLock: boolean | undefined,
	endToEndEncryption: boolean | undefined,
	endToEndEncryptionLock: boolean | undefined,
	lockedUnmanaged: boolean | undefined,
	raiseHandEnabledUnmanaged: boolean | undefined,
	localRecordingEnabledUnmanaged: boolean | undefined,
	lockedLock: boolean | undefined,
	raiseHandEnabledLock: boolean | undefined,
	localRecordingEnabledLock: boolean | undefined,
	chatEnabledUnmanaged: boolean | undefined,
	breakoutsEnabledUnmanaged: boolean | undefined,
	filesharingEnabledUnmanaged: boolean | undefined,
	reactionsEnabledLock: boolean | undefined,
	reactionsEnabledUnmanaged: boolean | undefined,
	chatEnabledLock: boolean | undefined,
	breakoutsEnabledLock: boolean | undefined,
	filesharingEnabledLock: boolean | undefined,
	maxMeetingMinutesUnmanaged?: number | null,
	maxMeetingMinutesLock?: boolean | number | null,
	attendanceDays?: number | null,
	attendanceDaysLock?: boolean | number | null,
	tracker: string,
	maxFileSize: string, // number,
	background: string,
	logo: string,
	defaultRoleId: string, // number,
	tenantPermissionLimitRole: string, // number,
}
export type DefaultOptionTypes = Array<Default>
