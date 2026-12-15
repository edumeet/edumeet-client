import { Logger } from './Logger';

const logger = new Logger('staleBuild');

export const STALE_BUILD_RELOAD_KEY = 'edumeet.staleBuildReloadAt';
const QUIET_MS = 10_000;
let reloading = false;

export const reloadingForUpdate = (): boolean => reloading;

export const shouldReload = (now: number, lastReload: number | undefined, inCall: boolean): boolean =>
	!inCall && (lastReload === undefined || now - lastReload > QUIET_MS);

const readLastReload = (): number | undefined | null => {
	try {
		const value = sessionStorage.getItem(STALE_BUILD_RELOAD_KEY);

		return value ? Number(value) : undefined;
	} catch {
		return null;
	}
};

export const reloadOnStaleBuild = (inCall: () => boolean): void => {
	window.addEventListener('vite:preloadError', (event) => {
		const lastReload = readLastReload();
		const error = (event as Event & { payload?: unknown }).payload;

		if (lastReload === null || !shouldReload(Date.now(), lastReload, inCall())) {
			logger.warn('a part of the page could not be loaded [error:%o]', error);

			return;
		}

		try {
			sessionStorage.setItem(STALE_BUILD_RELOAD_KEY, String(Date.now()));
		} catch {
			return;
		}

		logger.warn('a part of the page could not be loaded, probably after an update; reloading [error:%o]', error);
		event.preventDefault();
		reloading = true;
		window.location.reload();
	});
};
