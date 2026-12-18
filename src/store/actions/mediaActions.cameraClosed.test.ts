import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, askForMediaOnJoin: true, browserWarnings: [], resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({}));

import { configureStore } from '@reduxjs/toolkit';
import meSlice, { meActions } from '../slices/meSlice';
import settingsSlice from '../slices/settingsSlice';
import permissionsSlice, { permissionsActions } from '../slices/permissionsSlice';
import notificationsSlice from '../slices/notificationsSlice';
import roomSlice from '../slices/roomSlice';
import { permissions } from '../../utils/roles';
import { BackgroundType } from '../../utils/types';
import { stopPreviewWebcam, updatePreviewWebcam, updateVideoSettings, updateWebcam } from './mediaActions';

type FakeTrack = EventTarget & { id: string; stop: ReturnType<typeof vi.fn>; getSettings: () => { deviceId: string; width: number; height: number } };

const fakeTrack = (id: string): FakeTrack => Object.assign(new EventTarget(), { id, stop: vi.fn(), getSettings: () => ({ deviceId: 'camera', width: 640, height: 360 }) });

const streamOf = (track: FakeTrack) => ({ getVideoTracks: () => [ track ] });

const setup = ({ cameraOn = false, preview = false, blur = false } = {}) => {
	const sender = {
		running: cameraOn,
		track: cameraOn ? fakeTrack('webcam') : null as FakeTrack | null,
		start: vi.fn(async ({ track }: { track: FakeTrack }) => {
			sender.running = true;
			sender.track = track;
		}),
		stop: vi.fn(() => {
			sender.running = false;
			sender.track = null;
		}),
	};
	const mediaService = {
		previewWebcamTrack: preview ? fakeTrack('preview') : null as FakeTrack | null,
		previewWebcamRequest: 0,
		mediaSenders: { webcam: sender, extravideo: {} },
	};
	const deviceService = { updateMediaDevices: vi.fn(async () => undefined), getDeviceId: () => 'camera' };
	const effectsService = { effectTracks: new Map(), stop: vi.fn(), applyEffect: vi.fn() };
	const store = configureStore({
		reducer: { me: meSlice.reducer, settings: settingsSlice.reducer, permissions: permissionsSlice.reducer, notifications: notificationsSlice.reducer, room: roomSlice.reducer },
		middleware: (getDefaultMiddleware) => getDefaultMiddleware({
			thunk: { extraArgument: { mediaService, deviceService, effectsService, config: {} } },
			serializableCheck: false,
			immutableCheck: false,
		}),
	});
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<void>;

	store.dispatch(permissionsActions.setPermissions([ permissions.SHARE_VIDEO ]));
	if (cameraOn) store.dispatch(meActions.setWebcamEnabled(true));
	if (preview) store.dispatch(meActions.setPreviewWebcamTrackId('preview'));
	if (blur) store.dispatch(meActions.setVideoBackgroundEffect({ type: BackgroundType.BLUR }));

	return { mediaService, effectsService, sender, store, dispatch };
};

describe('the camera is closed when nothing uses it any more', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		getUserMedia.mockReset();
	});

	it('starts the preview again after the camera is restarted with new settings', async () => {
		const { mediaService, store, dispatch } = setup({ cameraOn: true, preview: true });
		const webcam = fakeTrack('new-webcam');
		const preview = fakeTrack('new-preview');

		getUserMedia.mockResolvedValueOnce(streamOf(webcam)).mockResolvedValueOnce(streamOf(preview));

		await dispatch(updateVideoSettings());

		expect(getUserMedia).toHaveBeenCalledTimes(2);
		expect(mediaService.previewWebcamTrack).toBe(preview);
		expect(store.getState().me.previewWebcamTrackId).toBe(preview.id);
	});

	it('does not start the preview again when it was stopped during the restart', async () => {
		const { mediaService, sender, store, dispatch } = setup({ cameraOn: true, preview: true });
		const webcam = fakeTrack('new-webcam');
		let answer = (): void => undefined;

		getUserMedia.mockReturnValueOnce(new Promise((resolve) => {
			answer = () => resolve(streamOf(webcam));
		}));

		const restart = dispatch(updateVideoSettings());

		await vi.waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(1));
		await dispatch(stopPreviewWebcam());
		answer();
		await restart;

		expect(getUserMedia).toHaveBeenCalledTimes(1);
		expect(sender.track).toBe(webcam);
		expect(mediaService.previewWebcamTrack).toBeNull();
		expect(store.getState().me.previewWebcamTrackId).toBeUndefined();
	});

	it('starts the preview again when a second change comes in during the restart', async () => {
		const { mediaService, store, dispatch } = setup({ cameraOn: true, preview: true });
		const webcam = fakeTrack('new-webcam');
		const preview = fakeTrack('new-preview');
		let answer = (): void => undefined;

		getUserMedia.mockReturnValueOnce(new Promise((resolve) => {
			answer = () => resolve(streamOf(webcam));
		})).mockResolvedValueOnce(streamOf(preview));

		const first = dispatch(updateVideoSettings());

		await vi.waitFor(() => expect(getUserMedia).toHaveBeenCalledTimes(1));
		await dispatch(updateVideoSettings());
		answer();
		await first;

		expect(mediaService.previewWebcamTrack).toBe(preview);
		expect(store.getState().me.previewWebcamTrackId).toBe(preview.id);
	});

	it('closes the preview camera when its background effect fails to start', async () => {
		const { mediaService, effectsService, store, dispatch } = setup({ blur: true });
		const camera = fakeTrack('camera');

		getUserMedia.mockResolvedValueOnce(streamOf(camera));
		effectsService.applyEffect.mockRejectedValueOnce(new Error('no model'));

		await dispatch(updatePreviewWebcam());

		expect(camera.stop).toHaveBeenCalled();
		expect(mediaService.previewWebcamTrack).toBeNull();
		expect(store.getState().me.previewWebcamTrackId).toBeUndefined();
	});

	it('closes the camera when its background effect fails to start in a room', async () => {
		const { mediaService, effectsService, sender, store, dispatch } = setup({ blur: true });
		const camera = fakeTrack('camera');

		getUserMedia.mockResolvedValueOnce(streamOf(camera));
		effectsService.applyEffect.mockRejectedValueOnce(new Error('no model'));

		await dispatch(updateWebcam());

		expect(camera.stop).toHaveBeenCalled();
		expect(sender.start).not.toHaveBeenCalled();
		expect(mediaService.previewWebcamTrack).toBeNull();
		expect(store.getState().me.webcamEnabled).toBe(false);
	});

	it('closes the preview camera taken over by the room when its background effect fails to start', async () => {
		const { mediaService, effectsService, sender, dispatch } = setup({ preview: true, blur: true });
		const preview = mediaService.previewWebcamTrack as FakeTrack;

		effectsService.applyEffect.mockRejectedValueOnce(new Error('no model'));

		await dispatch(updateWebcam());

		expect(getUserMedia).not.toHaveBeenCalled();
		expect(preview.stop).toHaveBeenCalled();
		expect(sender.start).not.toHaveBeenCalled();
		expect(mediaService.previewWebcamTrack).toBeNull();
	});
});
