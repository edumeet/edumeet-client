import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { attendanceXlsx } from './attendanceXlsx';
import { AttendanceList, AttendancePerson } from './types';

const labels = { name: 'Name', accountName: 'Account', email: 'Email', joined: 'Joined', left: 'Left', minutes: 'Minutes' };
const start = new Date(2026, 9, 5, 12, 0, 0).getTime();
const minute = 60_000;
const noonOnThatDay = 46_300.5;

const person = (props: Partial<AttendancePerson>): AttendancePerson => ({ name: 'Kate', guest: true, accountName: null, email: null, stays: [ { joinedAt: start, leftAt: start + minute } ], seconds: 60, ...props });
const files = (...people: AttendancePerson[]) => unzipSync(attendanceXlsx({ id: 1, roomId: 2, title: null, startedAt: start, endedAt: start + (60 * minute), expiresAt: 0, peopleCount: people.length, people } as AttendanceList, labels, 'Lists & more'));
const rows = (...people: AttendancePerson[]): string[] => strFromU8(files(...people)['xl/worksheets/sheet1.xml']).match(/<row .*?<\/row>/gs) ?? [];

describe('attendanceXlsx', () => {
	it('has the parts of a workbook with one sheet', () => {
		const workbook = files(person({}));

		expect(Object.keys(workbook).sort()).toEqual([ '[Content_Types].xml', '_rels/.rels', 'xl/_rels/workbook.xml.rels', 'xl/styles.xml', 'xl/workbook.xml', 'xl/worksheets/sheet1.xml' ]);
		expect(strFromU8(workbook['xl/workbook.xml'])).toContain('<sheet name="Lists &amp; more" ');
	});

	it('has one row for each time someone was there, with real dates and numbers', () => {
		const stays = [ { joinedAt: start, leftAt: start + (30 * minute) }, { joinedAt: start + (60 * minute), leftAt: null } ];
		const [ header, first, second, ...more ] = rows(person({ accountName: 'Kate Example', email: 'kate@example.org', stays }));

		expect(header).toMatch(/>Name<.+>Account<.+>Email<.+>Joined \(.+\)<.+>Left \(.+\)<.+>Minutes</);
		expect(first).toContain('>Kate Example<');
		expect(first).toContain(`<c r="D2" s="2"><v>${noonOnThatDay}</v></c>`);
		expect(first).toContain('<c r="F2" s="0"><v>30</v></c>');
		expect(second).toContain('<c r="D3" ');
		expect(second).not.toMatch(/r="[EF]3"/);
		expect(more).toEqual([]);
	});

	it.each([ '=1+1', '007', '3-4', ' two spaces  ', 'Zażółć Ґалина 李 😀' ])('keeps the name %j as it was typed', (name) => {
		expect(rows(person({ name }))[1]).toContain(`t="inlineStr"><is><t xml:space="preserve">${name}</t>`);
	});

	it('stays a valid file with special characters in a name', () => {
		expect(rows(person({ name: '<b>"A" & B</b>\u0000\u0007\uD800\uFFFF' }))[1]).toContain('>&lt;b&gt;&quot;A&quot; &amp; B&lt;/b&gt;<');
	});
});
