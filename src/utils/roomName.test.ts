import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('./nativeApp', () => ({ nativeBridge: () => window.edumeetNative }));

import { savedRoomName, saveOpenedRoomName, saveRoomName } from './roomName';

const page = (inApp: boolean) => {
	const history = {
		state: { idx: 0 } as Record<string, unknown> | null,
		replaceState: vi.fn((state: Record<string, unknown>) => { history.state = state; })
	};
	const stored = new Map<string, string>();

	vi.stubGlobal('window', { history, ...(inApp && { edumeetNative: {} }) });
	vi.stubGlobal('sessionStorage', {
		getItem: (key: string) => stored.get(key) ?? null,
		setItem: (key: string, value: string) => { stored.set(key, value); }
	});

	return { history, stored };
};

afterEach(() => vi.unstubAllGlobals());

describe('the room name of the landing page in a browser', () => {
	let browser: ReturnType<typeof page>;

	beforeEach(() => { browser = page(false); });

	it('is kept in the history entry, next to what the router keeps there', () => {
		expect(savedRoomName()).toBe('');
		saveRoomName('Team Room');
		expect(savedRoomName()).toBe('Team Room');
		expect(browser.history.state).toEqual({ idx: 0, roomName: 'Team Room' });
		expect(browser.stored.size).toBe(0);
	});

	it('does not write the same name twice', () => {
		saveRoomName('room');
		saveRoomName('room');
		expect(browser.history.replaceState).toHaveBeenCalledTimes(1);
	});

	it('is not changed by an opened room', () => {
		saveOpenedRoomName('linked');
		expect(browser.history.replaceState).not.toHaveBeenCalled();
		expect(savedRoomName()).toBe('');
	});
});

describe('the room name of the landing page in the phone apps', () => {
	it('is still there on a page opened anew, and an opened room replaces it', () => {
		const app = page(true);

		saveRoomName('typed');
		app.history.state = null;
		expect(savedRoomName()).toBe('typed');
		saveOpenedRoomName('Linked Room');
		expect(savedRoomName()).toBe('Linked Room');
		expect(app.history.replaceState).not.toHaveBeenCalled();
	});
});
