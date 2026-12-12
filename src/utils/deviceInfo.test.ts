import { afterEach, describe, expect, it, vi } from 'vitest';

const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15';

// The parser reads the user agent when the module loads, so every case loads it again.
const device = async (userAgent: string, maxTouchPoints: number) => {
	vi.resetModules();
	vi.stubGlobal('navigator', { userAgent, maxTouchPoints });

	return (await import('./deviceInfo')).deviceInfo();
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('device platform', () => {
	it.each([
		[ 'iPad, Safari (Mac user agent, touch screen)', MAC_SAFARI, 5, 'tablet' ],
		[ 'Mac', MAC_SAFARI, 0, 'desktop' ],
		[ 'iPhone', 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1', 5, 'mobile' ],
		[ 'Android tablet', 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 5, 'tablet' ],
		[ 'Windows laptop with a touch screen', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 10, 'desktop' ],
	])('%s', async (_device, userAgent, maxTouchPoints, expected) => {
		expect((await device(userAgent, maxTouchPoints)).platform).toBe(expected);
	});

	it('keeps macOS as the operating system of an iPad', async () => {
		expect((await device(MAC_SAFARI, 5)).os).toBe('macos');
	});
});
