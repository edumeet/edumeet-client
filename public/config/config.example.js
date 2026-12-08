/**
 * eduMEET client configuration (example), 4.2+
 *
 * This file is loaded by the browser (public/config/config.example.js) and must define
 * a single global `config` object (window.config).
 *
 * Notes:
 * - You can override only what you need. Unspecified keys fall back to built-in defaults.
 * - `theme` is merged into the app's Material UI theme (ThemeOptions), so you can override
 *	 any MUI theme option (e.g. `palette.primary.main`).
 */

var config = {
	/**
	 * If true, the user must authenticate before joining.
	 */
	loginEnabled: false,

	/**
	 * Optional: management service URL (used by some deployments).
	 * Leave undefined to disable.
	 */
	managementUrl: undefined,

	/**
	 * Optional: address of the SIP gateway for room systems, with https://.
	 * When set, /sip-signin lets a person sign in on their phone and give their
	 * rights to a room system in a call. Needs loginEnabled and managementUrl.
	 */
	sipGatewayUrl: undefined,

	/**
	 * Room-server websocket port used in development builds.
	 */
	developmentPort: 8443,

	/**
	 * Room-server websocket port used in production builds.
	 */
	productionPort: 443,

	/**
	 * Optional: room-server hostname if it runs on a different host than the client.
	 * Leave undefined to use the current host.
	 */
	serverHostname: undefined,

	/**
	 * When leaving a room, keep the room name in the URL (handy for re-joining).
	 */
	keepRoomNameOnLeave: true,

	/**
	 * Ask for camera/microphone permissions on join.
	 */
	askForMediaOnJoin: true,

	/**
	 * Join a large room with microphone and camera off: when the room already has at
	 * least this many participants, both start off, even if they were on in the join
	 * dialog. Every microphone or camera that is on costs the server one consumer per
	 * participant. -1 means no limit.
	 */
	largeRoomThreshold: 50,

	/**
	 * Default webcam capture resolution: low | medium | high | veryhigh | ultra
	 */
	resolution: 'medium',

	/**
	 * Default webcam capture framerate (fps).
	 */
	frameRate: 30,

	/**
	 * Default screen sharing resolution: low | medium | high | veryhigh | ultra
	 */
	screenSharingResolution: 'veryhigh',

	/**
	 * Default screen sharing framerate (fps).
	 */
	screenSharingFrameRate: 5,

	/**
	 * Enable/disable simulcast for webcam video.
	 */
	simulcast: true,

	/**
	 * Enable/disable simulcast for screen sharing video.
	 */
	simulcastSharing: false,

	/**
	 * Enable/disable transcription UI. Off by default for privacy: the
	 * browser's speech recognition sends the speaker's audio to the browser
	 * vendor (Google for Chrome, Microsoft for Edge, Apple for Safari),
	 * outside edumeet and outside end-to-end encryption. Enable it only where
	 * your privacy notice covers that transfer. See README.md.
	 */
	transcriptionEnabled: false,

	/**
	 * Randomize the room name when it is blank.
	 */
	randomizeOnBlank: true,

	/**
	 * Optional: add the room name to the window title
	 */
	showRoomNameInTitle: true,

	/**
	 * Optional: enable QR code display in UI.
	 */
	qrCodeEnabled: false,

	/**
	 * Enable/disable tab 'My rooms' in landing page view
	 */
	myRoomsTabEnabled: true,

	/**
	 * Enable/disable tab 'My meetings' (upcoming calendar invites) on landing page
	 */
	myMeetingsTabEnabled: true,

	/**
	 * Optional: enable countdown timer in UI.
	 */
	countdownTimerEnabled: false,

	/**
	 * Optional: enable "info" tooltip in UI.
	 */
	infoTooltipEnabled: false,

	/**
	 * Optional: info tooltip title/description/link (used when infoTooltipEnabled is true).
	 */
	infoTooltipText: '',
	infoTooltipDesc: '',
	infoTooltipLink: '',

	/**
	 * Optional: show imprint/privacy links (blank hides them).
	 */
	imprintUrl: '',
	privacyUrl: '',

	/**
	 * Optional: region codes shown in the management UI's tenant editor for
	 * the per-tenant "limit media nodes to specific regions" picker. Leave
	 * empty (or omit) to hide the limit toggle in deployments that do not
	 * use region-based media-node binding.
	 *
	 * Values must match region labels used in the room-server's
	 * `countryToRegion` config; see room-server README for details.
	 *
	 * Examples:
	 *   knownRegions: []                  // disables the UI feature
	 *   knownRegions: ['EEA']             // single-region deployment
	 *   knownRegions: ['EEA', 'UA']       // mixed EEA + UA fleet
	 */
	knownRegions: [],

	/**
	 * Optional: login page image URL (blank disables).
	 */
	loginImageURL: '',

	/**
	 * Optional: group participants without video into one box instead of
	 * giving each of them a tile of their own.
	 */
	groupAudioOnly: true,

	/**
	 * Optional: hide participants without video.
	 */
	hideNonVideo: false,

	/**
	 * Optional: hide local self view.
	 */
	hideSelfView: false,

	/**
	 * Optional: enable reactions sound effects.
	 */
	reactionsSoundEnabled: false,

	/**
	 * Optional: time (ms) reactions remain visible.
	 */
	reactionsTimeout: 10000,

	/**
	 * Optional: enable redux action logging (debug).
	 */
	reduxLoggingEnabled: false,

	/**
	 * Optional: mask the display name in the ObserveRTC client monitoring
	 * attachments (see `clientMonitor` below), so that the samples leaving the
	 * client do not carry real participant names. Each name keeps the first
	 * letter of every word, the rest is replaced with dots: 'Jane Doe' is sent
	 * as 'J••• D••'.
	 *
	 * This affects monitoring data ONLY, the UI always shows real names.
	 *
	 * Default: false
	 */
	obfuscateDisplayName: false,

	/**
	 * Optional: connectivity reporting.
	 *
	 * When enabled, a red broken-link icon appears in the top bar for as long as
	 * media cannot get through, and the participant list gets a 'Check
	 * connection' button. Both open a dialog that walks the steps of connecting
	 * - network addresses, STUN/TURN reachability, ICE path, DTLS handshake,
	 * sending media, receiving media - marking each green, red or pending, with
	 * an explanation of whatever failed. That is what tells a blocked outgoing
	 * firewall apart from a filtered DTLS handshake or a dead relay.
	 *
	 * No dialog ever opens by itself; the user is never interrupted.
	 *
	 * Only the connectivity detectors count here. Quality problems (congestion,
	 * delay, loss, CPU) are reported by the separate quality badge instead - the
	 * call works in those cases, it is just worse.
	 *
	 * Requires `clientMonitor` to be enabled.
	 *
	 * Default: true
	 */
	connectivityCheckEnabled: true,

	/**
	 * Optional: enable p2p mode if supported by deployment.
	 */
	p2penabled: false,

	/**
	 * Audio preset name to use by default. Must exist in `audioPresets`.
	 */
	audioPreset: 'conference',

	/**
	 * Audio presets.
	 * Each preset defines WebRTC audio constraints and OPUS encoder settings.
	 */
	audioPresets: {
		// Default preset for meetings
		conference: {
			autoGainControl: true,
			echoCancellation: true,
			noiseSuppression: true,

			sampleRate: 48000,
			channelCount: 1,
			sampleSize: 16,

			opusStereo: false,
			opusDtx: false,
			opusFec: true,
			opusPtime: 20,
			opusMaxPlaybackRate: 48000
		},

		// Example: low-bandwidth preset
		low: {
			autoGainControl: true,
			echoCancellation: true,
			noiseSuppression: true,

			sampleRate: 16000,
			channelCount: 1,
			sampleSize: 16,

			opusStereo: false,
			opusDtx: true,
			opusFec: true,
			opusPtime: 20,
			opusMaxPlaybackRate: 16000
		}
	},

	/**
	 * Global audio constraint defaults (used by the currently selected preset).
	 * You typically don't need to override these if you use audioPresets.
	 */
	autoGainControl: true,
	echoCancellation: true,
	noiseSuppression: true,
	sampleRate: 48000,
	channelCount: 1,
	sampleSize: 16,

	/**
	 * OPUS defaults (used by the currently selected preset).
	 */
	opusStereo: false,
	opusDtx: false,
	opusFec: true,
	opusPtime: 20,
	opusMaxPlaybackRate: 48000,

	/**
	 * Optional: microphone sound below this level (dB, -100 to 0) is ignored by
	 * your own volume indicator and by the "muted but speaking" alert. A value
	 * closer to 0 ignores more. Users can change it in the advanced audio settings.
	 */
	noiseThreshold: -60,

	/**
	 * Notification sound configuration.
	 */
	notificationSounds: {
		// Enable/disable all notification sounds
		enabled: true
	},

	/**
	 * ObserverRTC client-monitor configuration.
	 *
	 * When set, the client collects WebRTC stats and detects congestion for the
	 * quality window and badges. With samplingPeriodInMs above 0 it also sends
	 * samples to the media node over a dedicated SCTP data channel
	 * (label: 'observertc-samples'). The media node stores them only with
	 * --samplesStorePath, and uploads them with --samplesUploadUri (S3 or HTTP);
	 * see docs/sample-storage.md in edumeet-media-node.
	 *
	 * Set to `undefined` to disable monitoring entirely. Omitting the key keeps
	 * the defaults documented below.
	 *
	 * The scores and the reasons behind them (per track and for the client as a
	 * whole) come from this monitor, so disabling it also empties the quality
	 * window.
	 *
	 * @see https://github.com/ObserveRTC/client-monitor-js
	 */
	clientMonitor: {
		/**
		 * How often (ms) the monitor polls WebRTC getStats().
		 * Lower values give finer resolution but increase CPU cost. This is also
		 * how often the quality window and the quality badges refresh.
		 * Default: 5000
		 */
		collectingPeriodInMs: 5000,

		/**
		 * How often (ms) a ClientSample is assembled and sent over the
		 * 'observertc-samples' data channel to the media node.
		 *
		 * 0: samples are NEVER created or sent. Stats are still collected
		 *    locally (collectingPeriodInMs still runs) so the scores, the
		 *    quality window and the quality badges keep working, but nothing
		 *    is transmitted to the media node.
		 *
		 * > 0: a sample is created and sent every N ms. Must be a positive
		 *      multiple of collectingPeriodInMs. The media node only persists
		 *      them when it runs with --samplesStorePath; otherwise they arrive
		 *      and are discarded.
		 *
		 * Default: 0 (collect locally, send nothing)
		 */
		samplingPeriodInMs: 0,

		/**
		 * Congestion detectors, one per direction. Both are on by default and
		 * raise 'uplink-congestion' / 'downlink-congestion' issues, which feed
		 * the score reasons behind the quality badge.
		 *
		 * Do NOT use the old combined `congestionDetector`, it is deprecated.
		 *
		 * minSeverity: how severe (0..1) an episode has to be before the issue
		 *              is raised; raise it to get fewer, stronger reports.
		 * *BloatingSaturatesAt: the bloating value treated as fully saturated
		 *              when scoring severity: pacer delay for the uplink, jitter
		 *              buffer delay for the downlink.
		 *
		 * Set either to null to disable that direction, or omit both to keep the
		 * library defaults.
		 */
		uplinkCongestionDetector: {
			minSeverity: 0.2,
			pacerBloatingSaturatesAt: 0.5,
		},

		downlinkCongestionDetector: {
			minSeverity: 0.2,
			bufferBloatingSaturatesAt: 0.5,
		},
	},

	/**
	 * Document/UI title.
	 */
	title: 'edumeet',

	/**
	 * Browser-specific warning banners shown on join.
	 * Each entry matches a browser name (bowser format) and displays
	 * a persistent notification. Set to [] to disable all warnings.
	 *
	 * variant: 'warning' (yellow), 'info' (blue), 'error' (red), 'success' (green)
	 */
	browserWarnings: [
		{
			browser: 'firefox',
			message: 'Firefox may experience audio/video issues in larger meetings. For best experience, use a Chromium-based browser (Chrome, Edge, Opera, Brave).',
			variant: 'warning'
		}
	],

	/**
	 * Theme/UI configuration (4.2+).
	 *
	 * This object is merged into the app's Material UI theme (ThemeOptions).
	 * You can override standard MUI theme fields, for example:
	 *
	 *	 palette: {
	 *		 primary: { main: '#1976d2' } // palette-primary-main
	 *	 }
	 */
	theme: {
		/**
		 * Background can be a CSS color/gradient.
		 */
		background:
			'linear-gradient(135deg, rgba(1,42,74,1) 0%, rgba(1,58,99,1) 50%, rgba(1,73,124,1) 100%)',

		/**
		 * Optional background image URL. If set, it is used as the page background image.
		 */
		backgroundImage: undefined,

		/**
		 * App bar background color.
		 */
		appBarColor: 'rgba(0, 0, 0, 0.4)',

		/**
		 * (4.2+) App bar text color.
		 */
		appBarTextColor: 'rgba(255, 255, 255, 1.0)',

		/**
		 * (4.2+) App bar icon color.
		 */
		appBarIconColor: 'rgba(255, 255, 255, 1.0)',

		/**
		 * Whether the app bar floats over the content.
		 */
		appBarFloating: true,

		/**
		 * (4.2+) Pre-call title background color.
		 */
		precallTitleColor: 'rgba(255, 255, 255, 1.0)',

		/**
		 * (4.2+) Pre-call title text color.
		 */
		precallTitleTextColor: 'rgba(0, 0, 0, 1.0)',

		/**
		 * (4.2+) Pre-call title icon color.
		 */
		precallTitleIconColor: 'rgba(0, 0, 0, 1.0)',

		/**
		 * Logo image URL.
		 */
		logo: 'images/logo.edumeet.svg',

		/**
		 * Logo image URL in the app bar. Unset: the logo, or the light eduMEET logo on the
		 * default dark app bar.
		 */
		appBarLogo: 'images/logo.edumeet.light.svg',

		/**
		 * Border style for the active speaker tile.
		 */
		activeSpeakerBorder: '1px solid rgba(255, 255, 255, 1.0)',

		/**
		 * Background color for video tiles.
		 * (typo kept for compatibility: videoBackroundColor)
		 */
		videoBackroundColor: 'rgba(49, 49, 49, 0.9)',

		/**
		 * Fallback avatar image URL.
		 */
		videoAvatarImage: 'images/buddy.svg',

		/**
		 * Border radius used across the UI.
		 */
		roundedness: 10,

		/**
		 * Side panel item colors and container background.
		 */
		sideContentItemColor: 'rgba(255, 255, 255, 0.4)',
		sideContentItemDarkColor: 'rgba(150, 150, 150, 0.4)',
		sideContainerBackgroundColor: 'rgba(255, 255, 255, 0.7)',

		/**
		 * Example MUI theme override (uncomment to use):
		 */
		// palette: {
		//	 primary: { main: '#1976d2' } // palette-primary-main
		// }
	}
};