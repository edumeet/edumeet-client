import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, askForMediaOnJoin: true, browserWarnings: [], resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({ ImageKeys: { VIDEO_BACKGROUND: 'videoBackgroundImage' } }));

import { configureStore } from '@reduxjs/toolkit';
import meSlice from '../slices/meSlice';
import settingsSlice, { settingsActions } from '../slices/settingsSlice';
import notificationsSlice from '../slices/notificationsSlice';
import permissionsSlice, { permissionsActions } from '../slices/permissionsSlice';
import roomSlice from '../slices/roomSlice';
import uiSlice from '../slices/uiSlice';
import { permissions } from '../../utils/roles';
import { BackgroundType } from '../../utils/types';
import { VideoBackgroundError } from '../../utils/videoBackgroundError';
import { restoreVideoBackground, setVideoBackground, setVideoBackgroundMode, updatePreviewWebcam, updateWebcam } from './mediaActions';

const fakeTrack = (id: string) => Object.assign(new EventTarget(), { id, stop: vi.fn(), getSettings: () => ({ deviceId: 'camera', width: 640, height: 360 }) });

const setup = (saved?: BackgroundType, loadEarmarkedImage: () => Promise<string | null> = async () => 'blob:stored') => {
	const clientImageService = {
		loadEarmarkedImage: vi.fn(loadEarmarkedImage),
		setEarmarkedImage: vi.fn(async () => undefined),
		getEarmarkedImage: vi.fn(async () => 'blob:chosen'),
	};
	const webcam = { running: false, track: undefined as unknown, start: vi.fn(async () => { webcam.running = true; }), stop: vi.fn() };
	const mediaService = { previewWebcamTrack: null, previewWebcamRequest: 0, mediaSenders: { webcam, extravideo: {} } };
	const deviceService = { updateMediaDevices: vi.fn(async () => undefined), getDeviceId: () => 'camera' };
	const effectsService = { effectTracks: new Map(), stop: vi.fn(), applyEffect: vi.fn(async () => fakeTrack('effect')) };
	const store = configureStore({
		reducer: { me: meSlice.reducer, settings: settingsSlice.reducer, permissions: permissionsSlice.reducer, notifications: notificationsSlice.reducer, room: roomSlice.reducer, ui: uiSlice.reducer },
		middleware: (getDefaultMiddleware) => getDefaultMiddleware({
			thunk: { extraArgument: { clientImageService, mediaService, deviceService, effectsService, config: {} } },
			serializableCheck: false,
			immutableCheck: false,
		}),
	});

	store.dispatch(permissionsActions.setPermissions([ permissions.SHARE_VIDEO ]));
	if (saved) store.dispatch(settingsActions.setVideoBackground(saved));

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<unknown>;

	return {
		clientImageService,
		effectsService,
		mediaService,
		webcam,
		dispatch,
		background: () => store.getState().me.videoBackgroundEffect,
		savedChoice: () => store.getState().settings.videoBackground,
		messages: () => store.getState().notifications.map(({ message }) => message),
	};
};

describe('restoring the video background after the page was loaded', () => {
	it('is off when nothing was chosen, without looking for an image', async () => {
		const { clientImageService, dispatch, background, savedChoice } = setup();

		await dispatch(restoreVideoBackground());

		expect(background()).toEqual({ type: BackgroundType.NONE });
		expect(savedChoice()).toBeUndefined();
		expect(clientImageService.loadEarmarkedImage).not.toHaveBeenCalled();
	});

	it('brings back blur', async () => {
		const { dispatch, background } = setup(BackgroundType.BLUR);

		expect(await dispatch(restoreVideoBackground())).toEqual({ type: BackgroundType.BLUR });
		expect(background()).toEqual({ type: BackgroundType.BLUR });
	});

	it('brings back the image', async () => {
		const { dispatch, background } = setup(BackgroundType.IMAGE);

		expect(await dispatch(restoreVideoBackground())).toEqual({ type: BackgroundType.IMAGE, url: 'blob:stored' });
		expect(background()).toEqual({ type: BackgroundType.IMAGE, url: 'blob:stored' });
	});

	it('blurs when the image is gone or cannot be read', async () => {
		for (const load of [ async () => null, async () => { throw new Error('no storage'); } ]) {
			const { dispatch, background } = setup(BackgroundType.IMAGE, load);

			await dispatch(restoreVideoBackground());

			expect(background()).toEqual({ type: BackgroundType.BLUR });
		}
	});

	it('reads the image once for callers at the same time', async () => {
		const { clientImageService, dispatch } = setup(BackgroundType.IMAGE);

		const results = await Promise.all([ dispatch(restoreVideoBackground()), dispatch(restoreVideoBackground()) ]);

		expect(clientImageService.loadEarmarkedImage).toHaveBeenCalledTimes(1);
		expect(results).toEqual([ { type: BackgroundType.IMAGE, url: 'blob:stored' }, { type: BackgroundType.IMAGE, url: 'blob:stored' } ]);
	});

	it('keeps what is chosen while the image is being read', async () => {
		let answer = (): void => undefined;
		const { dispatch, background } = setup(BackgroundType.IMAGE, () => new Promise((resolve) => { answer = () => resolve('blob:stored'); }));
		const restored = dispatch(restoreVideoBackground());

		await dispatch(setVideoBackgroundMode(BackgroundType.BLUR));
		answer();

		expect(await restored).toEqual({ type: BackgroundType.BLUR });
		expect(background()).toEqual({ type: BackgroundType.BLUR });
	});
});

describe('the camera starts with the restored video background', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
		getUserMedia.mockImplementation(async () => ({ getVideoTracks: () => [ fakeTrack('camera') ] }));
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		getUserMedia.mockReset();
	});

	it('in the preview', async () => {
		const { dispatch, effectsService, mediaService } = setup(BackgroundType.IMAGE);

		await dispatch(updatePreviewWebcam());

		expect(effectsService.applyEffect).toHaveBeenCalledWith(expect.objectContaining({ id: 'camera' }), { type: BackgroundType.IMAGE, url: 'blob:stored' });
		expect(mediaService.previewWebcamTrack).toMatchObject({ id: 'effect' });
	});

	it('in the room', async () => {
		const { dispatch, effectsService, webcam } = setup(BackgroundType.BLUR);

		await dispatch(updateWebcam());

		expect(effectsService.applyEffect).toHaveBeenCalledWith(expect.objectContaining({ id: 'camera' }), { type: BackgroundType.BLUR });
		expect(webcam.start).toHaveBeenCalledWith(expect.objectContaining({ track: expect.objectContaining({ id: 'effect' }) }));
	});

	it('without an effect when nothing was chosen', async () => {
		const { dispatch, effectsService, mediaService } = setup();

		await dispatch(updatePreviewWebcam());

		expect(effectsService.applyEffect).not.toHaveBeenCalled();
		expect(mediaService.previewWebcamTrack).toMatchObject({ id: 'camera' });
	});
});

describe('saving the choice', () => {
	it('saves blur, image and off', async () => {
		const { dispatch, savedChoice } = setup();

		for (const mode of [ BackgroundType.BLUR, BackgroundType.IMAGE, BackgroundType.NONE ]) {
			await dispatch(setVideoBackgroundMode(mode));
			expect(savedChoice()).toBe(mode);
		}
	});

	it('saves image when one is picked in the dialog', async () => {
		const { dispatch, savedChoice, background } = setup(BackgroundType.BLUR);

		await dispatch(setVideoBackground('beach.png'));

		expect(savedChoice()).toBe(BackgroundType.IMAGE);
		expect(background()).toEqual({ type: BackgroundType.IMAGE, url: 'blob:chosen' });
	});

	it('keeps the saved choice when there is no image yet and the dialog opens', async () => {
		const { dispatch, savedChoice } = setup(BackgroundType.BLUR, async () => null);

		await dispatch(setVideoBackgroundMode(BackgroundType.IMAGE));

		expect(savedChoice()).toBe(BackgroundType.BLUR);
	});
});

describe('a video background that cannot be started', () => {
	const getUserMedia = vi.fn();

	beforeEach(() => {
		vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } });
		vi.stubGlobal('document', Object.assign(new EventTarget(), { visibilityState: 'visible' }));
		getUserMedia.mockImplementation(async () => ({ getVideoTracks: () => [ fakeTrack('camera') ] }));
	});
	afterEach(() => {
		vi.unstubAllGlobals();
		getUserMedia.mockReset();
	});

	it('says so in words a user can act on, for the preview and in the room', async () => {
		for (const start of [ updatePreviewWebcam(), updateWebcam() ]) {
			const { effectsService, dispatch, messages } = setup(BackgroundType.BLUR);

			effectsService.applyEffect.mockRejectedValue(new VideoBackgroundError(new Error('Could not create ML Backend')));
			await dispatch(start);

			expect(messages()).toEqual([ 'The video background could not be started. Choose "Off" and turn the camera on, or reload the page and try again.' ]);
		}
	});

	it('keeps the message of the camera for a camera that cannot be started', async () => {
		getUserMedia.mockRejectedValue(Object.assign(new Error('busy'), { name: 'NotReadableError' }));

		const { dispatch, messages } = setup(BackgroundType.BLUR);

		await dispatch(updatePreviewWebcam());

		expect(messages()).toEqual([ 'Camera is already in use or could not start.' ]);
	});
});
