import { describe, expect, it } from 'vitest';
import { timeLimitWarningDelay } from './timeLimit';

const MINUTE = 60_000;

describe('timeLimitWarningDelay', () => {
	it('warns one minute before the end', () => {
		expect(timeLimitWarningDelay(40 * MINUTE, 0)).toBe(39 * MINUTE);
	});

	it('warns at once with a limit of one minute', () => {
		expect(timeLimitWarningDelay(MINUTE, 0)).toBe(0);
	});

	it('warns at once a joiner who comes in during the last minute', () => {
		expect(timeLimitWarningDelay(MINUTE, 40_000)).toBe(0);
	});

	it('warns at once when the end has passed', () => {
		expect(timeLimitWarningDelay(MINUTE, 2 * MINUTE)).toBe(0);
	});
});
