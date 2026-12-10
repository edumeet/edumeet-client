import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {} } }));
vi.mock('../actions/roomActions', () => ({ leaveRoom: vi.fn() }));
vi.mock('../actions/mediaActions', () => ({ pauseMic: vi.fn(), resumeMic: vi.fn(), toggleMic: vi.fn(), toggleWebcam: vi.fn() }));

import type { MiddlewareAPI } from '@reduxjs/toolkit';
import createNativeAppMiddleware from './nativeAppMiddleware';

const api = (current: () => unknown): MiddlewareAPI => ({ getState: current, dispatch: vi.fn() }) as unknown as MiddlewareAPI;

const meeting = (room: string, micEnabled: boolean, audioMuted: boolean, webcamEnabled: boolean) => ({
	room: { state: room },
	me: { micEnabled, audioMuted, webcamEnabled }
});

describe('nativeAppMiddleware', () => {
	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('sends the call state only when it changes', () => {
		const postMessage = vi.fn();
		let current = meeting('new', false, true, false);
		const next = vi.fn((action) => action);
		const handle = createNativeAppMiddleware()(api(() => current))(next);

		vi.stubGlobal('window', { edumeetNative: { postMessage } });

		handle({ type: 'a' });
		handle({ type: 'b' });
		current = meeting('joined', true, false, false);
		handle({ type: 'c' });
		current = meeting('joined', true, true, false);
		handle({ type: 'd' });
		handle({ type: 'e' });

		expect(next).toHaveBeenCalledTimes(5);
		expect(postMessage.mock.calls.map(([ message ]) => JSON.parse(message as string))).toEqual([
			{ type: 'callState', state: 'idle', mic: false, cam: false },
			{ type: 'callState', state: 'joined', mic: true, cam: false },
			{ type: 'callState', state: 'joined', mic: false, cam: false }
		]);
	});

	it('stays silent in a normal browser', () => {
		const next = vi.fn((action) => action);
		const handle = createNativeAppMiddleware()(api(() => meeting('joined', true, false, true)))(next);

		expect(handle({ type: 'a' })).toEqual({ type: 'a' });
		expect(next).toHaveBeenCalledTimes(1);
	});
});
