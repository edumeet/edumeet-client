import { describe, expect, it } from 'vitest';
import moment from 'moment';
import { DEFAULT_MEETING_MINUTES, endAfter, meetingMinutes } from './meetingDuration';

const at = (text: string) => moment(text, 'YYYY-MM-DD HH:mm');

describe('meetingMinutes', () => {
	it('is the length of a meeting whose end is after its start', () => {
		expect(meetingMinutes(at('2026-12-15 10:00'), at('2026-12-15 11:30'))).toBe(90);
		expect(meetingMinutes(at('2026-12-15 23:30'), at('2026-12-16 00:15'))).toBe(45);
	});

	it('is undefined when the end is not after the start or a value is missing', () => {
		expect(meetingMinutes(at('2026-12-15 10:00'), at('2026-12-15 10:00'))).toBeUndefined();
		expect(meetingMinutes(at('2026-12-15 10:00'), at('2026-12-15 09:00'))).toBeUndefined();
		expect(meetingMinutes(null, at('2026-12-15 09:00'))).toBeUndefined();
		expect(meetingMinutes(at('2026-12-15 10:00'), moment.invalid())).toBeUndefined();
	});
});

describe('endAfter', () => {
	it('keeps the meeting length when the start hour changes', () => {
		expect(endAfter(at('2026-12-15 14:00'), DEFAULT_MEETING_MINUTES)?.format('YYYY-MM-DD HH:mm')).toBe('2026-12-15 15:00');
		expect(endAfter(at('2026-12-15 09:30'), 90)?.format('YYYY-MM-DD HH:mm')).toBe('2026-12-15 11:00');
	});

	it('keeps the meeting length when the start day changes', () => {
		expect(endAfter(at('2026-12-18 10:00'), DEFAULT_MEETING_MINUTES)?.format('YYYY-MM-DD HH:mm')).toBe('2026-12-18 11:00');
		expect(endAfter(at('2026-12-18 23:30'), DEFAULT_MEETING_MINUTES)?.format('YYYY-MM-DD HH:mm')).toBe('2026-12-19 00:30');
	});

	it('leaves the start as it is', () => {
		const start = at('2026-12-15 14:00');

		endAfter(start, DEFAULT_MEETING_MINUTES);
		expect(start.format('HH:mm')).toBe('14:00');
	});

	it('gives no end for a start that is missing or not complete', () => {
		expect(endAfter(null, DEFAULT_MEETING_MINUTES)).toBeUndefined();
		expect(endAfter(moment.invalid(), DEFAULT_MEETING_MINUTES)).toBeUndefined();
	});
});
