import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { attendanceCsv, attendanceFileName } from './attendanceCsv';
import { AttendanceList, AttendancePerson } from './types';

const labels = { name: 'Name', accountName: 'Account', email: 'Email', joined: 'Joined', left: 'Left', minutes: 'Minutes' };
const start = new Date(2026, 9, 5, 9, 0, 0).getTime();
const minute = 60_000;

const person = (props: Partial<AttendancePerson>): AttendancePerson => ({ name: 'Kate', guest: true, accountName: null, email: null, stays: [ { joinedAt: start, leftAt: start + minute } ], seconds: 60, ...props });
const list = (...people: AttendancePerson[]): AttendanceList => ({ id: 1, roomId: 2, title: null, startedAt: start, endedAt: start + (60 * minute), expiresAt: 0, peopleCount: people.length, people });
const rows = (csv: string): string[] => csv.split('\r\n').slice(1, -1);
const inTimezone = (timeZone: string) => vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({ timeZone } as Intl.ResolvedDateTimeFormatOptions);

beforeEach(() => { inTimezone('Europe/London'); });
afterEach(() => { vi.restoreAllMocks(); });

describe('attendanceCsv', () => {
	it('is UTF-8 with a byte order mark, so that spreadsheets read names in every script', () => {
		const bytes = new TextEncoder().encode(attendanceCsv(list(person({ name: 'Zażółć Ґалина 李' })), labels, 'en'));

		expect([ ...bytes.slice(0, 3) ]).toEqual([ 0xef, 0xbb, 0xbf ]);
		expect(new TextDecoder('utf-8', { fatal: true }).decode(bytes)).toContain('Zażółć Ґалина 李');
	});

	it('has one row for each time someone was there', () => {
		const stays = [ { joinedAt: start, leftAt: start + (30 * minute) }, { joinedAt: start + (45 * minute), leftAt: null } ];
		const csv = attendanceCsv(list(person({ accountName: 'Kate Example', email: 'kate@example.org', stays })), labels, 'en');

		expect(csv).toMatch(/^\uFEFFName,Account,Email,Joined \(.+\),Left \(.+\),Minutes\r\n/);
		expect(rows(csv)).toEqual([
			'Kate,Kate Example,kate@example.org,2026-10-05 09:00:00,2026-10-05 09:30:00,30',
			'Kate,Kate Example,kate@example.org,2026-10-05 09:45:00,,'
		]);
	});

	it('uses the separator spreadsheets expect in the language eduMEET is shown in', () => {
		expect(rows(attendanceCsv(list(person({})), labels, 'pl'))[0]).toMatch(/^Kate;;;2026/);
		expect(rows(attendanceCsv(list(person({})), labels, 'en'))[0]).toMatch(/^Kate,,,2026/);
	});

	it.each([
		[ 'Europe/Berlin', ';' ],
		[ 'Europe/Warsaw', ';' ],
		[ 'Europe/London', ',' ],
		[ 'Europe/Dublin', ',' ],
		[ 'America/New_York', ',' ],
		[ 'UTC', ',' ],
	])('in English, uses the separator of the Windows settings usual in %s', (timezone, separator) => {
		inTimezone(timezone);

		expect(rows(attendanceCsv(list(person({})), labels, 'en'))[0].startsWith(`Kate${separator}`)).toBe(true);
		expect(rows(attendanceCsv(list(person({})), labels, 'pl'))[0].startsWith('Kate;')).toBe(true);
	});

	it('quotes separators and quotes in names', () => {
		expect(rows(attendanceCsv(list(person({ name: 'Example, "Kate"' })), labels, 'en'))[0]).toMatch(/^"Example, ""Kate""",/);
	});

	it.each([ '=1+1', '+1', '-1', '@SUM(A1)', '\tx' ])('a name such as %j is no formula', (name) => {
		expect(rows(attendanceCsv(list(person({ name })), labels, 'en'))[0].startsWith(`'${name},`)).toBe(true);
	});
});

describe('attendanceFileName', () => {
	it('names the room and the start, without characters a file name cannot have', () => {
		expect(attendanceFileName('a/b: c', start, 'csv')).toBe('a_b_ c-2026-10-05-0900.csv');
	});
});
