import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, askForMediaOnJoin: true, browserWarnings: [], resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({ ImageKeys: { VIDEO_BACKGROUND: 'videoBackgroundImage' } }));

import { configureStore } from '@reduxjs/toolkit';
import meSlice, { meActions } from '../slices/meSlice';
import settingsSlice from '../slices/settingsSlice';
import uiSlice from '../slices/uiSlice';
import { BackgroundConfig, BackgroundType } from '../../utils/types';
import { setVideoBackgroundMode } from './mediaActions';

const setup = (storedImage: string | null, current?: BackgroundConfig) => {
	const clientImageService = { loadEarmarkedImage: vi.fn(async () => storedImage) };
	const mediaService = { mediaSenders: { webcam: { running: false }, extravideo: {} } };
	const effectsService = { stop: vi.fn(), applyEffect: vi.fn(), effectTracks: new Map() };
	const store = configureStore({
		reducer: { me: meSlice.reducer, settings: settingsSlice.reducer, ui: uiSlice.reducer },
		middleware: (getDefaultMiddleware) => getDefaultMiddleware({
			thunk: { extraArgument: { clientImageService, mediaService, effectsService } },
			serializableCheck: false,
			immutableCheck: false,
		}),
	});

	if (current) store.dispatch(meActions.setVideoBackgroundEffect(current));

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<void>;
	const background = () => store.getState().me.videoBackgroundEffect;
	const dialogOpen = () => store.getState().ui.videoBackgroundDialogOpen;

	return { clientImageService, dispatch, background, dialogOpen };
};

describe('switching the video background between off, blur and image', () => {
	it('turns blur on and off', async () => {
		const { dispatch, background, dialogOpen } = setup(null);

		await dispatch(setVideoBackgroundMode(BackgroundType.BLUR));
		expect(background()).toEqual({ type: BackgroundType.BLUR });

		await dispatch(setVideoBackgroundMode(BackgroundType.NONE));
		expect(background()).toEqual({ type: BackgroundType.NONE });
		expect(dialogOpen()).toBe(false);
	});

	it('brings back the image chosen last without opening the dialog', async () => {
		const { dispatch, background, dialogOpen } = setup('blob:stored', { type: BackgroundType.BLUR });

		await dispatch(setVideoBackgroundMode(BackgroundType.IMAGE));

		expect(background()).toEqual({ type: BackgroundType.IMAGE, url: 'blob:stored' });
		expect(dialogOpen()).toBe(false);
	});

	it('opens the dialog and keeps blur when no image has been chosen yet', async () => {
		const { dispatch, background, dialogOpen } = setup(null, { type: BackgroundType.BLUR });

		await dispatch(setVideoBackgroundMode(BackgroundType.IMAGE));

		expect(background()).toEqual({ type: BackgroundType.BLUR });
		expect(dialogOpen()).toBe(true);
	});

	it('opens the dialog and keeps the image when image is chosen while it is on', async () => {
		const current = { type: BackgroundType.IMAGE, url: 'blob:current' };
		const { clientImageService, dispatch, background, dialogOpen } = setup('blob:stored', current);

		await dispatch(setVideoBackgroundMode(BackgroundType.IMAGE));

		expect(background()).toEqual(current);
		expect(dialogOpen()).toBe(true);
		// Reading it again would revoke the address of the image that is in use.
		expect(clientImageService.loadEarmarkedImage).not.toHaveBeenCalled();
	});

	it('ignores a second press while the first is still being carried out', async () => {
		const { clientImageService, dispatch, background, dialogOpen } = setup('blob:stored');

		const first = dispatch(setVideoBackgroundMode(BackgroundType.IMAGE));
		const second = dispatch(setVideoBackgroundMode(BackgroundType.IMAGE));

		await Promise.all([ first, second ]);

		expect(clientImageService.loadEarmarkedImage).toHaveBeenCalledTimes(1);
		expect(background()).toEqual({ type: BackgroundType.IMAGE, url: 'blob:stored' });
		expect(dialogOpen()).toBe(false);

		// The next press is carried out again.
		await dispatch(setVideoBackgroundMode(BackgroundType.BLUR));
		expect(background()).toEqual({ type: BackgroundType.BLUR });
	});
});
