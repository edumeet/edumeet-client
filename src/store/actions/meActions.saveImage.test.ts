import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, askForMediaOnJoin: true, browserWarnings: [], resolution: 'medium', aspectRatio: 1.778, frameRate: 30 } }));
vi.mock('../store', () => ({}));
vi.mock('../../services/clientImageService', () => ({ ImageKeys: { VIDEO_BACKGROUND: 'videoBackgroundImage', DESKTOP_BACKGROUND: 'userDesktopBackgroundImage' } }));
vi.mock('../../components/translated/translatedComponents', () => ({ imageNotAddedLabel: (fileName: string) => `not added: ${fileName}` }));

import { configureStore } from '@reduxjs/toolkit';
import meSlice from '../slices/meSlice';
import notificationsSlice from '../slices/notificationsSlice';
import { saveImage } from './meActions';

const setup = (saveImageAndThumbnail: () => Promise<unknown>) => {
	const store = configureStore({
		reducer: { me: meSlice.reducer, notifications: notificationsSlice.reducer },
		middleware: (getDefaultMiddleware) => getDefaultMiddleware({
			thunk: { extraArgument: { clientImageService: { saveImageAndThumbnail: vi.fn(saveImageAndThumbnail) } } },
			serializableCheck: false,
			immutableCheck: false,
		}),
	});

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch = (thunk: unknown) => store.dispatch(thunk as any) as Promise<unknown>;

	return { store, dispatch };
};

const file = (name: string) => new File([ 'x' ], name);

describe('saving a background image', () => {
	it('adds the thumbnail of an image', async () => {
		const thumbnail = { imageName: 'tree.jpg', thumbnailUrl: 'blob:tree' };
		const { store, dispatch } = setup(async () => thumbnail);

		expect(await dispatch(saveImage(file('tree.jpg')))).toEqual(thumbnail);
		expect(store.getState().me.thumbnailList).toEqual([ thumbnail ]);
		expect(store.getState().notifications).toHaveLength(0);
	});

	it('tells the user when a file is not an image and adds nothing', async () => {
		const { store, dispatch } = setup(async () => {
			throw new Error('Failed to load image');
		});

		expect(await dispatch(saveImage(file('notes.pdf')))).toBeUndefined();
		expect(store.getState().me.thumbnailList).toEqual([]);
		expect(store.getState().notifications).toHaveLength(1);
		expect(store.getState().notifications[0]).toMatchObject({ message: 'not added: notes.pdf', options: { variant: 'error' } });
	});
});
