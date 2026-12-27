import moment from 'moment';
import { AttendanceList } from './types';

export interface AttendanceCsvLabels {
	name: string;
	accountName: string;
	email: string;
	joined: string;
	left: string;
	minutes: string;
}

const UTF8_BOM = '\uFEFF';

const localTime = (ms: number | null): string => (ms === null ? '' : moment(ms).locale('en')
	.format('YYYY-MM-DD HH:mm:ss'));

const usesDecimalComma = (language: string): boolean => new Intl.NumberFormat(language).format(1.5)
	.includes(',');

const cell = (value: string): string => {
	const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

	return /[",;\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const attendanceCsv = (list: AttendanceList, labels: AttendanceCsvLabels, language: string): string => {
	const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const header = [ labels.name, labels.accountName, labels.email, `${labels.joined} (${timezone})`, `${labels.left} (${timezone})`, labels.minutes ];
	const rows = (list.people ?? []).flatMap(({ name, accountName, email, stays }) => stays.map(({ joinedAt, leftAt }) => [
		name,
		accountName ?? '',
		email ?? '',
		localTime(joinedAt),
		localTime(leftAt),
		leftAt === null ? '' : String(Math.round((leftAt - joinedAt) / 60_000)),
	]));
	const delimiter = usesDecimalComma(language) ? ';' : ',';

	return UTF8_BOM + [ header, ...rows ].map((row) => `${row.map(cell).join(delimiter)}\r\n`).join('');
};

export const attendanceCsvName = (roomName: string, startedAt: number): string =>
	`${roomName.replace(/[\\/:*?"<>|]/g, '_')}-${moment(startedAt).locale('en')
		.format('YYYY-MM-DD-HHmm')}.csv`;
