import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, askForMediaOnJoin: true, browserWarnings: [], resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({ ImageKeys: { VIDEO_BACKGROUND: 'videoBackgroundImage', DESKTOP_BACKGROUND: 'userDesktopBackgroundImage' } }));

import { configureStore } from '@reduxjs/toolkit';
import meSlice, { meActions } from '../slices/meSlice';
import settingsSlice from '../slices/settingsSlice';
import uiSlice from '../slices/uiSlice';
import { BackgroundConfig, BackgroundType } from '../../utils/types';
import { clearImageStorage } from './meActions';

const red = { imageName: 'red.png', thumbnailUrl: 'blob:red-thumb' };

const setup = (camera: BackgroundConfig, room: boolean) => {
	const clientImageService = {
		clearStorage: vi.fn(async () => undefined),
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

	store.dispatch(meActions.setThumbnailList([ red ]));
	store.dispatch(meActions.setVideoBackgroundEffect(camera));
	if (room) store.dispatch(meActions.setSelectedDestop({ imageName: 'userDesktopBackgroundImage', imageUrl: 'blob:room' }));

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<void>;

	return { clientImageService, dispatch, me: () => store.getState().me, savedChoice: () => store.getState().settings.videoBackground };
};

describe('removing all images', () => {
	it('switches a camera image background to blur and the room background to the default', async () => {
		const { clientImageService, dispatch, me, savedChoice } = setup({ type: BackgroundType.IMAGE, url: 'blob:red' }, true);

		await dispatch(clearImageStorage());

		expect(me().videoBackgroundEffect).toEqual({ type: BackgroundType.BLUR });
		expect(savedChoice()).toBe(BackgroundType.BLUR);
		expect(me().selectedDestop).toBeNull();
		expect(me().thumbnailList).toEqual([]);
		expect(clientImageService.clearStorage).toHaveBeenCalled();
		expect(clientImageService.removeEarmarkedImage).toHaveBeenCalledWith('videoBackgroundImage');
		expect(clientImageService.removeEarmarkedImage).toHaveBeenCalledWith('userDesktopBackgroundImage');
	});

	it('leaves blur and no background as they are', async () => {
		for (const camera of [ { type: BackgroundType.BLUR }, { type: BackgroundType.NONE } ]) {
			const { dispatch, me } = setup(camera, false);

			await dispatch(clearImageStorage());

			expect(me().videoBackgroundEffect).toEqual(camera);
		}
	});
});
