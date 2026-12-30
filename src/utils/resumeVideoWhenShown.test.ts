import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resumeVideoWhenShown } from './resumeVideoWhenShown';

const page = () => Object.assign(new EventTarget(), { visibilityState: 'visible' as 'visible' | 'hidden' });

const fakeVideo = () => {
	const video = Object.assign(new EventTarget(), {
		paused: false,
		srcObject: {} as object | null,
		play: vi.fn(async () => { video.paused = false; }),
	});

	return video;
};

describe('resumeVideoWhenShown', () => {
	let doc = page();
	let video = fakeVideo();
	let stop: () => void;

	const setVisibility = (visibilityState: 'visible' | 'hidden'): void => {
		doc.visibilityState = visibilityState;
		doc.dispatchEvent(new Event('visibilitychange'));
	};

	beforeEach(() => {
		doc = page();
		video = fakeVideo();
		vi.stubGlobal('document', doc);
		stop = resumeVideoWhenShown(video as unknown as HTMLVideoElement);
	});
	afterEach(() => vi.unstubAllGlobals());

	it('plays a video again that was paused in the background, only when the page is shown', () => {
		setVisibility('hidden');
		video.paused = true;
		video.dispatchEvent(new Event('leavepictureinpicture'));

		expect(video.play).not.toHaveBeenCalled();

		setVisibility('visible');

		expect(video.play).toHaveBeenCalledTimes(1);
	});

	it('plays the video again when its small window is closed on a visible page', () => {
		video.paused = true;
		video.dispatchEvent(new Event('leavepictureinpicture'));

		expect(video.play).toHaveBeenCalledTimes(1);
	});

	it('leaves a playing video and an element without a stream alone', () => {
		setVisibility('visible');
		video.paused = true;
		video.srcObject = null;
		setVisibility('visible');

		expect(video.play).not.toHaveBeenCalled();
	});

	it('goes on when the browser refuses to play', async () => {
		video.paused = true;
		video.play.mockRejectedValueOnce(new Error('NotAllowedError'));
		setVisibility('visible');
		await Promise.resolve();
		setVisibility('visible');

		expect(video.play).toHaveBeenCalledTimes(2);
	});

	it('does nothing after the tile is gone', () => {
		stop();
		video.paused = true;
		setVisibility('visible');
		video.dispatchEvent(new Event('leavepictureinpicture'));

		expect(video.play).not.toHaveBeenCalled();
	});
});
