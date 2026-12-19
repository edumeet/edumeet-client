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

describe('touch device with a Linux user agent', () => {
	const LINUX_CHROME = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36';
	const touchLinux = async (userAgent: string, maxTouchPoints: number) => {
		vi.resetModules();
		vi.stubGlobal('navigator', { userAgent, maxTouchPoints });

		return (await import('./deviceInfo')).isTouchDeviceWithLinuxUserAgent();
	};

	it.each([
		[ 'Android tablet that asks for the desktop site', LINUX_CHROME, 5, true ],
		[ 'Linux laptop', LINUX_CHROME, 0, false ],
		[ 'Linux, Firefox, no touch screen', 'Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Gecko/20100101 Firefox/162.0', 0, false ],
		[ 'Windows laptop with a touch screen', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 10, false ],
		[ 'iPad, Safari (Mac user agent, touch screen)', MAC_SAFARI, 5, false ],
		[ 'Android tablet with its own user agent', 'Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36', 5, false ],
	])('%s', async (_device, userAgent, maxTouchPoints, expected) => {
		expect(await touchLinux(userAgent, maxTouchPoints)).toBe(expected);
	});

	it('leaves the platform of such a tablet as it was', async () => {
		expect((await device(LINUX_CHROME, 5)).platform).toBe('desktop');
	});
});
