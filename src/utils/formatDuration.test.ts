import { afterEach, describe, expect, it } from 'vitest';
import { formatDuration, formatDurationUnits } from './formatDuration';
import { loadLocale } from './intlManager';

afterEach(() => loadLocale('en'));

describe('formatDurationUnits', () => {
	it.each([
		[ 'en', 0, '0 sec' ],
		[ 'en', 16, '16 sec' ],
		[ 'en', 60, '1 min' ],
		[ 'en', 25 * 60, '25 min' ],
		[ 'en', 60 * 60, '1 hr' ],
		[ 'en', 85 * 60, '1 hr 25 min' ],
		[ 'en', (60 * 60) - 1, '1 hr' ],
		[ 'pl', 16, '16 sek.' ],
		[ 'pl', 85 * 60, '1 godz. 25 min' ],
		[ 'de', 85 * 60, '1 Std. 25 Min.' ],
	])('%s: %i seconds are %s', async (locale, seconds, text) => {
		await loadLocale(locale);

		expect(formatDurationUnits(seconds).replace(/\u00a0|\u202f/g, ' ')).toBe(text);
	});
});

describe('formatDuration', () => {
	it('stays a running clock', () => {
		expect(formatDuration(16_000)).toBe('00:16');
		expect(formatDuration(5_100_000)).toBe('1:25:00');
	});
});
