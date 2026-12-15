import { describe, expect, it } from 'vitest';
import { shouldReload } from './staleBuild';

describe('shouldReload', () => {
	const now = 1_800_000_000_000;

	it('reloads a page that has not reloaded for this before', () => {
		expect(shouldReload(now, undefined, false)).toBe(true);
	});

	it('reloads again only after a quiet time, so a missing file cannot make it loop', () => {
		expect(shouldReload(now, now - 3_000, false)).toBe(false);
		expect(shouldReload(now, now - 10_000, false)).toBe(false);
		expect(shouldReload(now, now - 10_001, false)).toBe(true);
	});

	it('never reloads during a call', () => {
		expect(shouldReload(now, undefined, true)).toBe(false);
		expect(shouldReload(now, now - 60_000, true)).toBe(false);
	});
});
