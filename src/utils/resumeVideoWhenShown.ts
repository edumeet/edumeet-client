import { Logger } from './Logger';

const logger = new Logger('resumeVideoWhenShown');

export const resumeVideoWhenShown = (video: HTMLVideoElement): (() => void) => {
	const resume = (): void => {
		if (document.visibilityState !== 'visible' || !video.srcObject || !video.paused) return;

		video.play().catch((error) => logger.debug('play() failed [error:%o]', error));
	};

	document.addEventListener('visibilitychange', resume);
	video.addEventListener('leavepictureinpicture', resume);

	return () => {
		document.removeEventListener('visibilitychange', resume);
		video.removeEventListener('leavepictureinpicture', resume);
	};
};
