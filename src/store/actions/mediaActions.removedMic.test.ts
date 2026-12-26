import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, noiseThreshold: -60, resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({}));

import { configureStore } from '@reduxjs/toolkit';
import meSlice, { meActions } from '../slices/meSlice';
import settingsSlice, { settingsActions } from '../slices/settingsSlice';
import permissionsSlice, { permissionsActions } from '../slices/permissionsSlice';
import notificationsSlice from '../slices/notificationsSlice';
import { permissions } from '../../utils/roles';
import { stopMic, updateMic } from './mediaActions';

class FakeTrack extends EventTarget {
	id: string;
	stop = vi.fn();

	constructor(private deviceId: string) {
		super();
		this.id = `${deviceId}-track`;
	}

	getSettings() {
		return { deviceId: this.deviceId };
	}
}

const mics = (...deviceIds: string[]) => deviceIds.map((deviceId) => ({ deviceId, kind: 'audioinput', label: deviceId })) as MediaDeviceInfo[];

const setup = (platform: string) => {
	const initialMe = meSlice.getInitialState();
	let present = mics('headset', 'phone');
	const micSender = {
		running: false,
		paused: false,
		track: null as FakeTrack | null,
		volumeWatcher: { setThreshold: vi.fn() },
		start: vi.fn(async ({ track }: { track: FakeTrack }) => {
			micSender.running = true;
			micSender.track = track;
		}),
		stop: vi.fn(() => {
			micSender.running = false;
		}),
	};
	const deviceService = {
		getDeviceId: (deviceId?: string) => (present.find((device) => device.deviceId === deviceId) ?? present[0])?.deviceId,
		updateMediaDevices: vi.fn(async () => {
			store.dispatch(meActions.setDevices(present));
		}),
	};
	const store = configureStore({
		reducer: { me: meSlice.reducer, settings: settingsSlice.reducer, permissions: permissionsSlice.reducer, notifications: notificationsSlice.reducer },
		preloadedState: { me: { ...initialMe, browser: { ...initialMe.browser, platform }, devices: present } },
		middleware: (getDefaultMiddleware) => getDefaultMiddleware({
			thunk: { extraArgument: { mediaService: { previewMicTrack: null, mediaSenders: { mic: micSender } }, deviceService, config: {} } },
			serializableCheck: false,
			immutableCheck: false,
		}),
	});
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<void>;

	store.dispatch(permissionsActions.setPermissions([ permissions.SHARE_AUDIO ]));
	store.dispatch(settingsActions.setSelectedAudioDevice('headset'));

	const endMic = ({ muted = false, removed = true } = {}): void => {
		if (removed) present = mics('phone');
		micSender.running = false;
		if (!muted) {
			store.dispatch(meActions.setLostAudio(true));
			store.dispatch(meActions.setAudioMuted(true));
		}
		store.dispatch(meActions.setMicEnabled(false));
		micSender.track?.dispatchEvent(new Event('ended'));
	};
	const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

	return { store, dispatch, micSender, deviceService, endMic, settle };
};

describe('the microphone in use is removed', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		getUserMedia.mockImplementation(async (constraints: { audio: { deviceId: { exact: string } } }) => {
			const track = new FakeTrack(constraints.audio.deviceId.exact);

			return { getAudioTracks: () => [ track ] };
		});
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('document', { visibilityState: 'visible' });
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		getUserMedia.mockReset();
	});

	it.each([ 'mobile', 'tablet' ])('goes on with another microphone on a %s device', async (platform) => {
		const { store, dispatch, micSender, endMic, settle } = setup(platform);

		await dispatch(updateMic());
		endMic();
		await settle();

		expect(micSender.track?.getSettings().deviceId).toBe('phone');
		expect(store.getState().me).toMatchObject({ micEnabled: true, audioMuted: false, lostAudio: false });
	});

	it('does not try again and again when the other microphone ends too', async () => {
		const { store, dispatch, micSender, endMic, settle } = setup('mobile');

		await dispatch(updateMic());
		endMic();
		await settle();
		endMic();
		await settle();

		expect(micSender.start).toHaveBeenCalledTimes(2);
		expect(store.getState().me.micEnabled).toBe(false);
	});

	it('does not open a microphone when the removed one was muted', async () => {
		const { store, dispatch, micSender, endMic, settle } = setup('mobile');

		await dispatch(updateMic());
		store.dispatch(meActions.setAudioMuted(true));
		endMic({ muted: true });
		await settle();

		expect(micSender.start).toHaveBeenCalledTimes(1);
		expect(store.getState().me).toMatchObject({ micEnabled: false, audioMuted: true });
	});

	it('leaves the microphone off when it ended but is still there', async () => {
		const { store, dispatch, micSender, endMic, settle } = setup('mobile');

		await dispatch(updateMic());
		endMic({ removed: false });
		await settle();

		expect(micSender.start).toHaveBeenCalledTimes(1);
		expect(store.getState().me.micEnabled).toBe(false);
	});

	it('leaves the microphone off when the user turns it off meanwhile', async () => {
		const { store, dispatch, micSender, endMic, settle } = setup('mobile');

		await dispatch(updateMic());
		endMic();
		await dispatch(stopMic());
		await settle();

		expect(micSender.start).toHaveBeenCalledTimes(1);
		expect(store.getState().me.micEnabled).toBe(false);
	});

	it('stays off when it is turned off while the other microphone opens', async () => {
		const { store, dispatch, micSender, endMic, settle } = setup('mobile');

		await dispatch(updateMic());

		const phone = new FakeTrack('phone');
		let open = (): void => {};

		getUserMedia.mockImplementationOnce(() => new Promise((resolve) => { open = () => resolve({ getAudioTracks: () => [ phone ] }); }));
		endMic();
		await settle();
		await dispatch(stopMic());
		open();
		await settle();

		expect(phone.stop).toHaveBeenCalled();
		expect(micSender.start).toHaveBeenCalledTimes(1);
		expect(store.getState().me).toMatchObject({ micEnabled: false, audioMuted: true, audioInProgress: false });
	});

	it('stays off when the microphone is removed while the page is in the background', async () => {
		const { store, dispatch, micSender, endMic, settle } = setup('mobile');

		await dispatch(updateMic());
		vi.stubGlobal('document', { visibilityState: 'hidden' });
		endMic();
		await settle();

		expect(micSender.start).toHaveBeenCalledTimes(1);
		expect(store.getState().me.micEnabled).toBe(false);
	});

	it('turns the microphone off on a computer, as before', async () => {
		const { store, dispatch, micSender, deviceService, endMic, settle } = setup('desktop');

		await dispatch(updateMic());
		endMic();
		await settle();

		expect(deviceService.updateMediaDevices).not.toHaveBeenCalled();
		expect(micSender.start).toHaveBeenCalledTimes(1);
		expect(store.getState().me.micEnabled).toBe(false);
	});
});
