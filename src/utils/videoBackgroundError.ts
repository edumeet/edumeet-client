export class VideoBackgroundError extends Error {
	constructor(cause: unknown) {
		super('The video background could not be started', { cause });
		this.name = 'VideoBackgroundError';
	}
}
