import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, noiseThreshold: -60, resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({}));

import { configureStore } from '@reduxjs/toolkit';
import meSlice from '../slices/meSlice';
import settingsSlice, { settingsActions } from '../slices/settingsSlice';
import permissionsSlice from '../slices/permissionsSlice';
import notificationsSlice from '../slices/notificationsSlice';
import roomSlice from '../slices/roomSlice';
import signalingSlice, { signalingActions } from '../slices/signalingSlice';
import { stopPreviewMic, updatePreviewMic } from './mediaActions';
import { browserInfo } from '../../utils/deviceInfo';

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

const newPage = () => Object.assign(new EventTarget(), { visibilityState: 'visible' as 'visible' | 'hidden' });

let page = newPage();

const setVisibility = (visibilityState: 'visible' | 'hidden'): void => {
	page.visibilityState = visibilityState;
	page.dispatchEvent(new Event('visibilitychange'));
};

const setup = (os = 'android') => {
	const mediaService = { previewMicTrack: null as FakeTrack | null, previewMicRequest: 0 };
	const connected = [ 'phone', 'headset' ];
	let known = [ ...connected ];
	const deviceService = {
		updateMediaDevices: vi.fn(async () => { known = [ ...connected ]; }),
		getDeviceId: (deviceId: string) => (known.includes(deviceId) ? deviceId : known[0]),
	};
	const me = meSlice.getInitialState();
	const store = configureStore({
		reducer: {
			me: meSlice.reducer,
			settings: settingsSlice.reducer,
			permissions: permissionsSlice.reducer,
			notifications: notificationsSlice.reducer,
			room: roomSlice.reducer,
			signaling: signalingSlice.reducer,
		},
		preloadedState: { me: { ...me, browser: { ...me.browser, os } } },
		middleware: (getDefaultMiddleware) => getDefaultMiddleware({
			thunk: { extraArgument: { mediaService, deviceService, config: {} } },
			serializableCheck: false,
			immutableCheck: false,
		}),
	});
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<void>;

	store.dispatch(settingsActions.setSelectedAudioDevice('headset'));

	return { mediaService, connected, store, dispatch };
};

describe('the microphone preview while the page is in the background', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		getUserMedia.mockImplementation(async (constraints: { audio: { deviceId: { exact: string } } }) => {
			const track = fakeTrack(constraints.audio.deviceId.exact);

			return { getAudioTracks: () => [ track ] };
		});
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		page = newPage();
		vi.stubGlobal('document', page);
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		vi.restoreAllMocks();
		getUserMedia.mockReset();
	});

	const startPreview = async ({ dispatch, mediaService }: ReturnType<typeof setup>) => {
		await dispatch(updatePreviewMic({ newDeviceId: 'headset' }));

		return mediaService.previewMicTrack as FakeTrack;
	};

	it.each([
		[ 'an Android phone', 'android', 5 ],
		[ 'an iPhone', 'ios', 5 ],
		[ 'an iPad, which sends the user agent of a Mac', 'macos', 5 ],
	])('closes the microphone and opens the same one again when the page is shown: %s', async (_device, os, maxTouchPoints) => {
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia }, maxTouchPoints });
		vi.spyOn(browserInfo, 'getOSName').mockReturnValue(os);

		const context = setup(os);
		const first = await startPreview(context);

		setVisibility('hidden');

		expect(first.stop).toHaveBeenCalled();
		expect(context.mediaService.previewMicTrack).toBeNull();
		expect(context.store.getState().me.previewMicTrackId).toBeUndefined();

		setVisibility('visible');
		await vi.waitFor(() => expect(context.store.getState().me.previewMicTrackId).toBeDefined());

		expect(getUserMedia).toHaveBeenCalledTimes(2);
		expect(context.mediaService.previewMicTrack?.getSettings().deviceId).toBe('headset');

		setVisibility('hidden');

		expect(context.mediaService.previewMicTrack).toBeNull();
	});

	it('leaves the microphone off when the user turned it off', async () => {
		const context = setup();

		await startPreview(context);
		await context.dispatch(stopPreviewMic());
		setVisibility('hidden');
		setVisibility('visible');

		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(context.mediaService.previewMicTrack).toBeNull();
	});

	it('closes a microphone that opens after the page went to the background', async () => {
		const context = setup();

		page.visibilityState = 'hidden';
		await context.dispatch(updatePreviewMic({ newDeviceId: 'headset' }));

		expect(context.mediaService.previewMicTrack).toBeNull();
	});

	it('opens another microphone when the headset is gone by then', async () => {
		const context = setup();

		await startPreview(context);
		setVisibility('hidden');
		context.connected.pop();
		setVisibility('visible');
		await vi.waitFor(() => expect(context.store.getState().me.previewMicTrackId).toBeDefined());

		expect(context.mediaService.previewMicTrack?.getSettings().deviceId).toBe('phone');
	});

	it('keeps the microphone from the start of joining on, and on other systems', async () => {
		for (const [ os, join ] of [ [ 'android', signalingActions.connect ], [ 'android', signalingActions.connected ], [ 'ios', signalingActions.connect ], [ 'ios', signalingActions.connected ], [ 'macos', null ], [ 'windows', null ] ] as const) {
			vi.spyOn(browserInfo, 'getOSName').mockReturnValue(os);

			const context = setup(os);

			if (join) context.store.dispatch(join());
			const track = await startPreview(context);

			setVisibility('hidden');

			expect(track.stop).not.toHaveBeenCalled();
			expect(context.mediaService.previewMicTrack).toBe(track);

			setVisibility('visible');
		}
	});
});
