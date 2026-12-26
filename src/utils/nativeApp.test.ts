import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./edumeetConfig', () => ({ default: { theme: { background: 'linear-gradient(135deg, #1a2b3c 0%, #000000 100%)' } } }));
vi.mock('../store/actions/roomActions', () => ({ leaveRoom: () => ({ type: 'test/leaveRoom' }) }));
vi.mock('../store/actions/mediaActions', () => ({
	pauseMic: () => ({ type: 'test/pauseMic' }),
	resumeMic: () => ({ type: 'test/resumeMic' }),
	stopMic: () => ({ type: 'test/stopMic' }),
	toggleMic: () => ({ type: 'test/toggleMic' }),
	toggleWebcam: () => ({ type: 'test/toggleWebcam' })
}));

import type { AppDispatch, RootState } from '../store/store';
import { callStateMessage, handleAppMessage, listenToApp, sendToApp, themeBackgroundColor } from './nativeApp';
import { nativeAppActions } from '../store/slices/nativeAppSlice';
import { meActions } from '../store/slices/meSlice';
import nativeAppSlice from '../store/slices/nativeAppSlice';
import { roomActions } from '../store/slices/roomSlice';

interface FakeState {
	room: { state: string };
	me: { micEnabled: boolean; audioMuted: boolean; webcamEnabled: boolean; lostAudio?: boolean };
	nativeApp: { held: boolean; mutedBySystem: boolean; micOffForCall: boolean };
}

const state = (
	patch: Partial<FakeState['me']> = {}, held = false, room = 'joined', mutedBySystem = false, micOffForCall = false
): RootState => ({
	room: { state: room },
	me: { micEnabled: true, audioMuted: false, webcamEnabled: false, ...patch },
	nativeApp: { held, mutedBySystem, micOffForCall }
}) as unknown as RootState;

const run = (message: Record<string, unknown>, current: RootState = state()) => {
	const dispatched: unknown[] = [];
	const dispatch = ((action: unknown) => {
		dispatched.push(action);

		return action;
	}) as unknown as AppDispatch;

	handleAppMessage(message, dispatch, () => current);

	return dispatched;
};

const types = (actions: unknown[]) => actions.map((action) => (action as { type: string }).type);

describe('handleAppMessage', () => {
	const postMessage = vi.fn();

	beforeEach(() => {
		postMessage.mockReset();
		vi.stubGlobal('window', { edumeetNative: { postMessage } });
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('switches to app mode and sends the theme colour', () => {
		const actions = run({ type: 'appInfo', features: [ 'callState', 'pip' ] });

		expect(actions).toEqual([ nativeAppActions.setInApp(), nativeAppActions.setAppRoutesAudio(false) ]);
		expect(postMessage).toHaveBeenCalledWith(JSON.stringify({ type: 'theme', background: '#1a2b3c' }));
	});

	it('leaves the audio devices to an app that announces audio routes', () => {
		expect(run({ type: 'appInfo', features: [ 'callState', 'audioRoutes' ] })).toContainEqual(nativeAppActions.setAppRoutesAudio(true));
		expect(run({ type: 'appInfo', features: 'audioRoutes' })).toContainEqual(nativeAppActions.setAppRoutesAudio(false));
		expect(run({ type: 'appInfo' })).toContainEqual(nativeAppActions.setAppRoutesAudio(false));
	});

	it('keeps only well-formed audio routes', () => {
		const actions = run({
			type: 'audioRoutes',
			current: { type: 4, name: 'Speaker' },
			available: [ { type: 1, name: 'Earpiece' }, { name: 'no type' }, null, { type: 2 } ]
		});

		expect(actions).toEqual([ nativeAppActions.setAudioRoutes([ { type: 1 }, { type: 2 } ]) ]);
	});

	it('runs the same actions as the page buttons', () => {
		expect(types(run({ type: 'action', action: 'toggleMic' }))).toEqual([ 'test/toggleMic' ]);
		expect(types(run({ type: 'action', action: 'toggleCam' }))).toEqual([ 'test/toggleWebcam' ]);
		expect(types(run({ type: 'action', action: 'leave' }))).toEqual([ 'test/leaveRoom' ]);
		expect(run({ type: 'action', action: 'format disk' })).toEqual([]);
	});

	it('follows the picture-in-picture state', () => {
		expect(run({ type: 'pip', active: true })).toEqual([ nativeAppActions.setPip(true) ]);
		expect(run({ type: 'pip' })).toEqual([ nativeAppActions.setPip(false) ]);
	});

	it('keeps a lost microphone from coming back during a hold', () => {
		const actions = run({ type: 'hold', held: true }, state({ micEnabled: false, audioMuted: true, lostAudio: true }));

		expect(actions).toContainEqual(nativeAppActions.setMicOffForCall(true));
		expect(types(actions)).toContain('test/stopMic');
	});

	it('closes an open microphone on hold, also a muted one, and does not open it afterwards', () => {
		expect(run({ type: 'hold', held: true }).slice(0, 2)).toEqual([ nativeAppActions.setHeld(true), nativeAppActions.setMicOffForCall(true) ]);
		expect(types(run({ type: 'hold', held: true }))[2]).toBe('test/stopMic');
		expect(types(run({ type: 'hold', held: true }, state({ audioMuted: true })))).toEqual([ nativeAppActions.setHeld.type, 'test/stopMic' ]);
		expect(types(run({ type: 'hold', held: true }, state({ micEnabled: false, audioMuted: true })))).toEqual([ nativeAppActions.setHeld.type ]);
		expect(types(run({ type: 'hold', held: false }, state({ micEnabled: false, audioMuted: true }, true)))).toEqual([ nativeAppActions.setHeld.type ]);
	});

	it('remembers only a microphone that was on, for the note after the phone call', () => {
		expect(types(run({ type: 'hold', held: true }, state({ audioMuted: true })))).not.toContain(nativeAppActions.setMicOffForCall.type);
		expect(run({ type: 'hold', held: false }, state({ micEnabled: false, audioMuted: true }, true, 'joined', false, true)))
			.toEqual([ nativeAppActions.setHeld(false) ]);
	});

	it('forgets the microphone of the phone call once it is on again or the meeting is left', () => {
		const { reducer } = nativeAppSlice;
		const off = reducer(undefined, nativeAppActions.setMicOffForCall(true));

		expect(reducer(off, meActions.setMicEnabled(false)).micOffForCall).toBe(true);
		expect(reducer(off, meActions.setMicEnabled(true)).micOffForCall).toBe(false);
		expect(reducer(off, roomActions.setState('left')).micOffForCall).toBe(false);
	});

	it('keeps the microphone off when a phone call starts in the lobby', () => {
		expect(run({ type: 'hold', held: true }, state({ micEnabled: false }, false, 'lobby')))
			.toEqual([ nativeAppActions.setHeld(true), meActions.setAudioMuted(true) ]);
	});

	it('applies headset mute and remembers that the system muted', () => {
		expect(run({ type: 'systemMute', muted: true }))
			.toEqual([ { type: 'test/pauseMic' }, nativeAppActions.setMutedBySystem(true) ]);
		expect(run({ type: 'systemMute', muted: true }, state({ micEnabled: false }))).toEqual([]);
	});

	it('only undoes a mute the system caused, and never during a hold', () => {
		expect(types(run({ type: 'systemMute', muted: false }, state({ audioMuted: true }, false, 'joined', true)))).toEqual([ 'test/resumeMic' ]);
		expect(run({ type: 'systemMute', muted: false }, state({ audioMuted: true }))).toEqual([]);
		expect(run({ type: 'systemMute', muted: false }, state({ audioMuted: true }, true, 'joined', true))).toEqual([]);
	});

	it('ignores unknown messages', () => {
		expect(run({ type: 'somethingNew' })).toEqual([]);
	});
});

describe('callStateMessage', () => {
	it('reports lobby and joined, and everything else as idle', () => {
		expect(callStateMessage(state({}, false, 'joined'))).toEqual({ type: 'callState', state: 'joined', mic: true, cam: false });
		expect(callStateMessage(state({ audioMuted: true, webcamEnabled: true }, false, 'lobby')))
			.toEqual({ type: 'callState', state: 'lobby', mic: false, cam: true });
		expect(callStateMessage(state({}, false, 'new')).state).toBe('idle');
		expect(callStateMessage(state({}, false, 'left')).state).toBe('idle');
	});
});

describe('the bridge', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('does nothing in a normal browser', () => {
		expect(() => sendToApp({ type: 'hello' })).not.toThrow();
		expect(() => listenToApp(vi.fn() as unknown as AppDispatch, () => state())).not.toThrow();
	});

	it('says hello and hands incoming messages to the handler', () => {
		const postMessage = vi.fn();
		// eslint-disable-next-line no-unused-vars
		let listener: ((event: MessageEvent<string>) => void) | undefined;
		const dispatch = vi.fn();

		vi.stubGlobal('window', {
			edumeetNative: {
				postMessage,
				addEventListener: (_type: string, callback: typeof listener) => { listener = callback; }
			}
		});
		listenToApp(dispatch as unknown as AppDispatch, () => state());

		expect(postMessage).toHaveBeenCalledWith(JSON.stringify({ type: 'hello' }));

		listener?.({ data: JSON.stringify({ type: 'pip', active: true }) } as MessageEvent<string>);
		listener?.({ data: 'not json' } as MessageEvent<string>);

		expect(dispatch).toHaveBeenCalledTimes(1);
		expect(dispatch).toHaveBeenCalledWith(nativeAppActions.setPip(true));
	});

	it('takes the first colour of the theme background', () => {
		expect(themeBackgroundColor()).toBe('#1a2b3c');
	});
});

describe('a mute by the system', () => {
	const muted = nativeAppSlice.reducer(undefined, nativeAppActions.setMutedBySystem(true));

	it('ends with opening the microphone again, so that a system unmute cannot switch it on', () => {
		expect(nativeAppSlice.reducer(muted, meActions.setAudioInProgress(true)).mutedBySystem).toBe(false);
	});

	it('stays while the microphone is left alone', () => {
		expect(nativeAppSlice.reducer(muted, meActions.setAudioInProgress(false)).mutedBySystem).toBe(true);
	});
});
