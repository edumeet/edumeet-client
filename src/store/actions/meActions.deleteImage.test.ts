import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, askForMediaOnJoin: true, browserWarnings: [], resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({ ImageKeys: { VIDEO_BACKGROUND: 'videoBackgroundImage', DESKTOP_BACKGROUND: 'userDesktopBackgroundImage' } }));

import { configureStore } from '@reduxjs/toolkit';
import meSlice, { meActions } from '../slices/meSlice';
import settingsSlice from '../slices/settingsSlice';
import uiSlice from '../slices/uiSlice';
import { BackgroundConfig, BackgroundType } from '../../utils/types';
import { deleteImage } from './meActions';

const red = { imageName: 'red.png', thumbnailUrl: 'blob:red-thumb' };
const blue = { imageName: 'blue.png', thumbnailUrl: 'blob:blue-thumb' };

const setup = (backgroundCopyOf: string, current: BackgroundConfig) => {
	const clientImageService = {
		isEarmarkedCopyOf: vi.fn(async (imageName: string) => imageName === backgroundCopyOf),
		deleteImage: vi.fn(async () => undefined),
		removeEarmarkedImage: vi.fn(async () => undefined),
	};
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

	store.dispatch(meActions.setThumbnailList([ red, blue ]));
	store.dispatch(meActions.setVideoBackgroundEffect(current));

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<void>;
	const background = () => store.getState().me.videoBackgroundEffect;
	const thumbnails = () => store.getState().me.thumbnailList.map((t) => t.imageName);

	const savedChoice = () => store.getState().settings.videoBackground;

	return { clientImageService, dispatch, background, savedChoice, thumbnails };
};

describe('deleting a saved image', () => {
	it('removes the video background and switches to blur when the image was the background', async () => {
		const { clientImageService, dispatch, background, savedChoice, thumbnails } = setup('red.png', { type: BackgroundType.IMAGE, url: 'blob:red' });

		await dispatch(deleteImage(red));

		expect(clientImageService.deleteImage).toHaveBeenCalledWith(red);
		expect(clientImageService.removeEarmarkedImage).toHaveBeenCalledWith('videoBackgroundImage');
		expect(background()).toEqual({ type: BackgroundType.BLUR });
		expect(savedChoice()).toBe(BackgroundType.BLUR);
		expect(thumbnails()).toEqual([ 'blue.png' ]);
	});

	it('checks whether the image is the background before it is gone', async () => {
		const { clientImageService, dispatch } = setup('red.png', { type: BackgroundType.IMAGE, url: 'blob:red' });

		await dispatch(deleteImage(red));

		expect(clientImageService.isEarmarkedCopyOf.mock.invocationCallOrder[0])
			.toBeLessThan(clientImageService.deleteImage.mock.invocationCallOrder[0]);
	});

	it('removes the stored background but keeps blur on when blur is on', async () => {
		const { clientImageService, dispatch, background } = setup('red.png', { type: BackgroundType.BLUR });

		await dispatch(deleteImage(red));

		expect(clientImageService.removeEarmarkedImage).toHaveBeenCalledWith('videoBackgroundImage');
		expect(background()).toEqual({ type: BackgroundType.BLUR });
	});

	it('keeps the background when another image is deleted', async () => {
		const { clientImageService, dispatch, background, thumbnails } = setup('red.png', { type: BackgroundType.IMAGE, url: 'blob:red' });

		await dispatch(deleteImage(blue));

		expect(clientImageService.removeEarmarkedImage).not.toHaveBeenCalled();
		expect(background()).toEqual({ type: BackgroundType.IMAGE, url: 'blob:red' });
		expect(thumbnails()).toEqual([ 'red.png' ]);
	});
});
