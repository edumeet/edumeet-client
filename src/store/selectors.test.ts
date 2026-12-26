import { describe, expect, it, vi } from 'vitest';

vi.mock('../utils/edumeetConfig', () => ({ default: { theme: {}, p2penabled: true } }));

import { activeSpeakerIdSelector, botsSelector, hiddenActiveSpeakerSelector, DeviceType, makeDeviceTypeSelector, p2pModeSelector, parentParticipantListSelector, peersArraySelector, previewMirroredSelector, selfViewMirroredSelector, spotlightAudioOnlyPeersSelector, spotlightPeersSelector, videoBoxesSelector } from './selectors';
import { RootState } from './store';
import { StateConsumer } from './slices/consumersSlice';
import { Peer } from './slices/peersSlice';

const SESSION = 'main';

type World = {
	peers: string[];
	cameras?: string[];
	screens?: string[];
	spotlights: string[];
	selectedPeers?: string[];
	maxActiveVideos?: number;
	groupAudioOnly?: boolean;
	hideNonVideo?: boolean;
	hideSelfView?: boolean;
	headless?: boolean;
	receiveVideo?: boolean;
};

const consumer = (peerId: string, source: StateConsumer['source']): StateConsumer => ({
	id: `${source}-${peerId}`,
	peerId,
	peerConsumer: true,
	kind: 'video',
	localPaused: false,
	remotePaused: false,
	source,
});

const state = ({
	peers,
	cameras = [],
	screens = [],
	spotlights,
	selectedPeers = [],
	maxActiveVideos = 3,
	groupAudioOnly = true,
	hideNonVideo = false,
	hideSelfView = false,
	headless = false,
	receiveVideo = true,
}: World): RootState => ({
	peers: Object.fromEntries(peers.map((id): [ string, Peer ] => [ id, { id, sessionId: SESSION } ])),
	consumers: [
		...cameras.map((id) => consumer(id, 'webcam')),
		...screens.map((id) => consumer(id, 'screen')),
	],
	roomSessions: {
		[SESSION]: {
			sessionId: SESSION,
			creationTimestamp: 0,
			windowedConsumers: [],
			spotlightConsumers: [],
			selectedPeers,
			spotlights,
			chatHistory: [],
			fileHistory: [],
		},
	},
	me: { sessionId: SESSION, receiveVideo },
	settings: { maxActiveVideos, groupAudioOnly, hideNonVideo, hideSelfView },
	room: { headless },
} as unknown as RootState);

const ids = (peers: { id: string }[]) => peers.map((p) => p.id);

// Slider at 4: me plus three others. Five cameras and three participants
// without video, listed by how recently they spoke.
const crowded = {
	peers: [ 'C1', 'C2', 'C3', 'C4', 'C5', 'A1', 'A2', 'A3' ],
	cameras: [ 'C1', 'C2', 'C3', 'C4', 'C5' ],
};

describe('spotlightPeersSelector with participants without video grouped', () => {
	it('shows cameras first and keeps one slot for the group box', () => {
		const s = state({ ...crowded, spotlights: [ 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A2', 'A3' ] });

		expect(spotlightPeersSelector(s)).toEqual([ 'C1', 'C2' ]);
		expect(videoBoxesSelector(s)).toBe(4);
	});

	it('reserves the box for cropped cameras even without audio-only peers', () => {
		const s = state({ peers: crowded.cameras, cameras: crowded.cameras, spotlights: crowded.cameras });

		expect(spotlightPeersSelector(s)).toEqual([ 'C1', 'C2' ]);
		expect(videoBoxesSelector(s)).toBe(4);
	});

	it('gives every slot to cameras when nobody needs the box', () => {
		const s = state({ peers: [ 'C1', 'C2' ], cameras: [ 'C1', 'C2' ], spotlights: [ 'C1', 'C2' ] });

		expect(spotlightPeersSelector(s)).toEqual([ 'C1', 'C2' ]);
		expect(videoBoxesSelector(s)).toBe(3);
	});
});

describe('spotlightPeersSelector with participants without video ungrouped', () => {
	const ungrouped = { ...crowded, groupAudioOnly: false };

	it('bounds the tiles by the slider and lets the speaker without video in', () => {
		const s = state({ ...ungrouped, spotlights: [ 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A2', 'A3' ] });

		expect(spotlightPeersSelector(s)).toEqual([ 'A1', 'C1', 'C2' ]);
		expect(ids(spotlightAudioOnlyPeersSelector(s))).toEqual([ 'A1' ]);
		expect(videoBoxesSelector(s)).toBe(4);
	});

	it('gives cropped cameras no avatar tile', () => {
		const s = state({ ...ungrouped, spotlights: [ 'C1', 'C2', 'C3', 'C4', 'C5', 'A1', 'A2', 'A3' ] });

		expect(spotlightPeersSelector(s)).toEqual([ 'C1', 'C2', 'C3' ]);
		expect(spotlightAudioOnlyPeersSelector(s)).toEqual([]);
		expect(videoBoxesSelector(s)).toBe(4);
	});

	it('keeps the visible set when a visible participant starts speaking', () => {
		const before = state({ ...ungrouped, spotlights: [ 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A2', 'A3' ] });
		const after = state({ ...ungrouped, spotlights: [ 'C2', 'A1', 'C1', 'C3', 'C4', 'C5', 'A2', 'A3' ] });

		expect(spotlightPeersSelector(after)).toEqual(spotlightPeersSelector(before));
	});

	it('replaces the least recent speaker, camera or not, when an invisible one speaks', () => {
		const s = state({ ...ungrouped, spotlights: [ 'A2', 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A3' ] });

		expect(spotlightPeersSelector(s)).toEqual([ 'A1', 'A2', 'C1' ]);
		expect(ids(spotlightAudioOnlyPeersSelector(s))).toEqual([ 'A1', 'A2' ]);
	});

	it('shows everyone when the room fits the slider', () => {
		const s = state({
			peers: [ 'C1', 'A1' ], cameras: [ 'C1' ], spotlights: [ 'C1', 'A1' ], groupAudioOnly: false,
		});

		expect(spotlightPeersSelector(s)).toEqual([ 'A1', 'C1' ]);
		expect(ids(spotlightAudioOnlyPeersSelector(s))).toEqual([ 'A1' ]);
		expect(videoBoxesSelector(s)).toBe(3);
	});

	it('turns cameras into avatar tiles without moving them when video reception is off', () => {
		const s = state({ ...ungrouped, spotlights: [ 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A2', 'A3' ], receiveVideo: false });

		expect(spotlightPeersSelector(s)).toEqual([ 'A1', 'C1', 'C2' ]);
		expect(ids(spotlightAudioOnlyPeersSelector(s))).toEqual([ 'C1', 'C2', 'A1' ]);
		expect(videoBoxesSelector(s)).toBe(4);
	});

	it('pins screen sharers and selected peers ahead of the speakers', () => {
		const s = state({
			...ungrouped,
			screens: [ 'C5' ],
			selectedPeers: [ 'A3' ],
			spotlights: [ 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A2', 'A3' ],
		});

		expect(spotlightPeersSelector(s)).toEqual([ 'A1', 'A3', 'C5' ]);
	});
});

describe('spotlightPeersSelector with participants without video hidden', () => {
	it('fills the slots with cameras whatever the group switch says', () => {
		for (const groupAudioOnly of [ true, false ]) {
			const s = state({
				...crowded, hideNonVideo: true, groupAudioOnly, spotlights: [ 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A2', 'A3' ],
			});

			expect(spotlightPeersSelector(s)).toEqual([ 'C1', 'C2', 'C3' ]);
			expect(videoBoxesSelector(s)).toBe(4);
		}
	});
});

describe('spotlightPeersSelector budget', () => {
	it('hands the self view slot to another participant when self view is hidden', () => {
		const grouped = state({ ...crowded, hideSelfView: true, spotlights: [ 'C1', 'C2', 'C3', 'C4', 'C5', 'A1', 'A2', 'A3' ] });
		const ungrouped = state({ ...crowded, hideSelfView: true, groupAudioOnly: false, spotlights: [ 'C1', 'C2', 'C3', 'C4', 'C5', 'A1', 'A2', 'A3' ] });

		expect(spotlightPeersSelector(grouped)).toEqual([ 'C1', 'C2', 'C3' ]);
		expect(videoBoxesSelector(grouped)).toBe(4);
		expect(spotlightPeersSelector(ungrouped)).toEqual([ 'C1', 'C2', 'C3', 'C4' ]);
		expect(videoBoxesSelector(ungrouped)).toBe(4);
	});

	it('treats the headless view like any client with the same settings', () => {
		const s = state({ ...crowded, headless: true, hideSelfView: true, groupAudioOnly: false, spotlights: [ 'A1', 'C1', 'C2', 'C3', 'C4', 'C5', 'A2', 'A3' ] });

		expect(spotlightPeersSelector(s)).toEqual([ 'A1', 'C1', 'C2', 'C3' ]);
		expect(videoBoxesSelector(s)).toBe(4);
	});
});

describe('headless peers', () => {
	it('are left out of every participant list and only listed by botsSelector', () => {
		const s = state({ peers: [ 'C1', 'A1' ], cameras: [ 'C1' ], spotlights: [ 'C1', 'A1' ], groupAudioOnly: false });
		const withBot = { ...s, peers: { ...s.peers, bot: { id: 'bot', sessionId: SESSION, displayName: 'Recorder', headless: true } } } as RootState;
		const withBotSpotlighted = {
			...withBot,
			roomSessions: { [SESSION]: { ...withBot.roomSessions[SESSION], spotlights: [ 'bot', 'C1', 'A1' ] } },
		} as RootState;

		expect(ids(peersArraySelector(withBotSpotlighted))).toEqual([ 'C1', 'A1' ]);
		expect(ids(botsSelector(withBotSpotlighted))).toEqual([ 'bot' ]);
		expect(ids(spotlightAudioOnlyPeersSelector(withBotSpotlighted))).toEqual([ 'A1' ]);
		expect(videoBoxesSelector(withBotSpotlighted)).toBe(3);
	});

	it('are shown only in the session the viewer is in', () => {
		const s = state({ peers: [ 'C1' ], cameras: [ 'C1' ], spotlights: [ 'C1' ] });
		const peers = {
			...s.peers,
			mainBot: { id: 'mainBot', sessionId: SESSION, headless: true },
			breakoutBot: { id: 'breakoutBot', sessionId: 'breakout-1', headless: true },
		};
		const withBots = { ...s, peers } as RootState;
		const inBreakout = { ...withBots, me: { ...withBots.me, sessionId: 'breakout-1' } } as RootState;

		expect(ids(botsSelector(withBots))).toEqual([ 'mainBot' ]);
		expect(ids(botsSelector(inBreakout))).toEqual([ 'breakoutBot' ]);
	});

	it('keep a call with a bot on the media node instead of peer to peer', () => {
		const one = state({ peers: [ 'C1' ], cameras: [ 'C1' ], spotlights: [ 'C1' ] });
		const oneAndBot = { ...one, peers: { ...one.peers, bot: { id: 'bot', sessionId: SESSION, headless: true } } } as RootState;

		expect(p2pModeSelector(one)).toBe(true);
		expect(p2pModeSelector(oneAndBot)).toBe(false);
	});

	it('keeps a lone participant with a bot on the media node, so the bot is not cut off when the next one arrives', () => {
		const alone = state({ peers: [], spotlights: [] });
		const aloneWithBot = { ...alone, peers: { bot: { id: 'bot', sessionId: SESSION, headless: true } } } as unknown as RootState;

		expect(p2pModeSelector(alone)).toBe(true);
		expect(p2pModeSelector(aloneWithBot)).toBe(false);
	});

	it('never goes peer to peer on a bot\'s own page', () => {
		const bot = state({ peers: [ 'C1' ], cameras: [ 'C1' ], spotlights: [ 'C1' ], headless: true });

		expect(p2pModeSelector(bot)).toBe(false);
	});
});

describe('moderators in the participant list', () => {
	const named = (peers: Record<string, Partial<Peer>>, spotlights: string[] = []) => {
		const s = state({ peers: Object.keys(peers), spotlights });

		return {
			...s,
			roomSessions: { [SESSION]: { ...s.roomSessions[SESSION], parent: true } },
			peers: Object.fromEntries(Object.entries(peers).map(([ id, p ]) => [ id, { id, sessionId: SESSION, displayName: id, ...p } ])),
		} as RootState;
	};

	it('come first, by name, ahead of raised hands and spotlights', () => {
		const s = named({
			Anne: {},
			Per: { raisedHand: true, raisedHandTimestamp: 1 },
			Ola: { moderator: true },
			Kari: { moderator: true, raisedHand: true, raisedHandTimestamp: 2 },
			Bo: {},
		}, [ 'Bo' ]);

		expect(ids(parentParticipantListSelector(s))).toEqual([ 'Kari', 'Ola', 'Per', 'Bo', 'Anne' ]);
	});

	it('leave the order as before when nobody else moderates', () => {
		const s = named({ Per: {}, Anne: { raisedHand: true, raisedHandTimestamp: 1 }, Bo: {} });

		expect(ids(parentParticipantListSelector(s))).toEqual([ 'Anne', 'Bo', 'Per' ]);
	});
});

describe('device types', () => {
	const on = (platform: string): RootState => ({ me: { browser: { platform } } }) as unknown as RootState;
	const only = (type: DeviceType) => makeDeviceTypeSelector({ phone: type === 'phone', tablet: type === 'tablet', computer: type === 'computer' });

	it.each([
		[ 'mobile', 'phone' ],
		[ 'tablet', 'tablet' ],
		[ 'desktop', 'computer' ],
		[ 'undefined', 'computer' ],
		[ 'tv', 'computer' ],
		[ '', 'computer' ],
	] as const)('platform "%s" is a %s', (platform, type) => {
		for (const candidate of [ 'phone', 'tablet', 'computer' ] as const) {
			expect(only(candidate)(on(platform))).toBe(candidate === type);
		}
	});
});

describe('selfViewMirroredSelector', () => {
	const cameras = [
		{ deviceId: 'front', label: 'camera 1, facing front', kind: 'videoinput' },
		{ deviceId: 'back', label: 'camera 0, facing back', kind: 'videoinput' },
		{ deviceId: 'usb', label: 'HD Pro Webcam C920', kind: 'videoinput' },
		{ deviceId: 'mic', label: 'Back microphone', kind: 'audioinput' },
	];
	const stateWith = (mirroredSelfView: boolean, selectedVideoDevice?: string, devices = cameras, platform = 'mobile', previewWebcamDeviceId?: string): RootState =>
		({ settings: { mirroredSelfView, selectedVideoDevice }, me: { devices, browser: { platform }, previewWebcamDeviceId } }) as unknown as RootState;

	it('mirrors cameras that face the user and cameras without facing', () => {
		expect(selfViewMirroredSelector(stateWith(true, 'front'))).toBe(true);
		expect(selfViewMirroredSelector(stateWith(true, 'usb'))).toBe(true);
	});

	it('does not mirror the back camera of a phone or tablet', () => {
		expect(selfViewMirroredSelector(stateWith(true, 'back'))).toBe(false);
		expect(selfViewMirroredSelector(stateWith(true, 'back', cameras, 'tablet'))).toBe(false);
		expect(selfViewMirroredSelector(stateWith(true, undefined, [ cameras[1], cameras[0] ]))).toBe(false);
	});

	it('does not mirror a back camera with a translated label', () => {
		const translated = [
			{ deviceId: 'front', label: 'Frontkamera', kind: 'videoinput', facingMode: 'user' },
			{ deviceId: 'back', label: 'Rückkamera', kind: 'videoinput', facingMode: 'environment' },
		];

		expect(selfViewMirroredSelector(stateWith(true, 'front', translated))).toBe(true);
		expect(selfViewMirroredSelector(stateWith(true, 'back', translated))).toBe(false);
	});

	it('leaves computers as they were: every camera follows the setting', () => {
		expect(selfViewMirroredSelector(stateWith(true, 'back', cameras, 'desktop'))).toBe(true);
		expect(selfViewMirroredSelector(stateWith(false, 'front', cameras, 'desktop'))).toBe(false);
	});

	it('looks at cameras only', () => {
		expect(selfViewMirroredSelector(stateWith(true, 'mic'))).toBe(true);
	});

	it('mirrors the preview by the camera it shows, before the choice is applied', () => {
		expect(previewMirroredSelector(stateWith(true, 'back', cameras, 'mobile', 'front'))).toBe(true);
		expect(previewMirroredSelector(stateWith(true, 'front', cameras, 'mobile', 'back'))).toBe(false);
		expect(previewMirroredSelector(stateWith(true, 'back'))).toBe(false);
		expect(selfViewMirroredSelector(stateWith(true, 'front', cameras, 'mobile', 'back'))).toBe(true);
	});

	it('takes the first camera when none is chosen, and follows the setting', () => {
		expect(selfViewMirroredSelector(stateWith(true, undefined))).toBe(true);
		expect(selfViewMirroredSelector(stateWith(true, 'gone'))).toBe(true);
		expect(selfViewMirroredSelector(stateWith(false, 'front'))).toBe(false);
		expect(selfViewMirroredSelector(stateWith(true, undefined, []))).toBe(true);
	});
});

describe('activeSpeakerIdSelector', () => {
	it('returns the speaker of the session I am in', () => {
		const s = { me: { sessionId: SESSION }, roomSessions: { [SESSION]: { activeSpeakerId: 'p1' } } } as unknown as RootState;

		expect(activeSpeakerIdSelector(s)).toBe('p1');
	});

	// The app's popup keeps showing the compact view after the meeting ends.
	it('returns nothing once the room session is gone', () => {
		const s = { me: { sessionId: SESSION }, roomSessions: {} } as unknown as RootState;

		expect(activeSpeakerIdSelector(s)).toBeUndefined();
	});
});

describe('hiddenActiveSpeakerSelector', () => {
	const speaking = (world: World, activeSpeakerId?: string): RootState => {
		const s = state(world);

		s.roomSessions[SESSION].activeSpeakerId = activeSpeakerId;
		(s.me as { id: string }).id = 'me';

		return s;
	};

	const hidden = { peers: [ 'C1', 'A1' ], cameras: [ 'C1' ], spotlights: [ 'C1', 'A1' ], hideNonVideo: true };

	it('returns a speaker without video while participants without video are hidden', () => {
		expect(hiddenActiveSpeakerSelector(speaking(hidden, 'A1'))?.id).toBe('A1');
	});

	it('returns nothing for a speaker whose camera is on screen', () => {
		expect(hiddenActiveSpeakerSelector(speaking(hidden, 'C1'))).toBeUndefined();
	});

	it('returns nothing while participants without video are shown', () => {
		expect(hiddenActiveSpeakerSelector(speaking({ ...hidden, hideNonVideo: false }, 'A1'))).toBeUndefined();
		expect(hiddenActiveSpeakerSelector(speaking({ ...hidden, hideNonVideo: false, groupAudioOnly: false }, 'A1'))).toBeUndefined();
	});

	it('returns nothing when nobody speaks or I speak', () => {
		expect(hiddenActiveSpeakerSelector(speaking(hidden))).toBeUndefined();
		expect(hiddenActiveSpeakerSelector(speaking(hidden, 'me'))).toBeUndefined();
	});

	it('returns nothing while a video is fullscreen', () => {
		const withShare = { ...hidden, screens: [ 'C1' ] };
		const fullscreen = speaking(withShare, 'A1');

		fullscreen.roomSessions[SESSION].fullscreenConsumer = 'screen-C1';
		expect(hiddenActiveSpeakerSelector(fullscreen)).toBeUndefined();
		expect(hiddenActiveSpeakerSelector(speaking(withShare, 'A1'))?.id).toBe('A1');
	});

	// Five cameras for three slots: C4 and C5 are cropped and no tile shows them.
	it('returns a speaker whose camera is cropped by the budget', () => {
		const cropped = { ...crowded, hideNonVideo: true, spotlights: [ 'C1', 'C2', 'C3', 'C4', 'C5', 'A1', 'A2', 'A3' ] };

		expect(hiddenActiveSpeakerSelector(speaking(cropped, 'C4'))?.id).toBe('C4');
		expect(hiddenActiveSpeakerSelector(speaking(cropped, 'C3'))).toBeUndefined();
	});
});
