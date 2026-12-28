import moment from 'moment';
import { AttendanceList } from './types';

export interface AttendanceLabels {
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

const inContinentalEurope = (timezone: string): boolean => timezone.startsWith('Europe/') && ![ 'Europe/London', 'Europe/Dublin' ].includes(timezone);

const cell = (value: string): string => {
	const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

	return /[",;\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const attendanceHeader = (labels: AttendanceLabels): string[] => {
	const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

	return [ labels.name, labels.accountName, labels.email, `${labels.joined} (${timezone})`, `${labels.left} (${timezone})`, labels.minutes ];
};

export const attendanceMinutes = (joinedAt: number, leftAt: number | null): number | null =>
	(leftAt === null ? null : Math.round((leftAt - joinedAt) / 60_000));

export const attendanceCsv = (list: AttendanceList, labels: AttendanceLabels, language: string): string => {
	const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
	const rows = (list.people ?? []).flatMap(({ name, accountName, email, stays }) => stays.map(({ joinedAt, leftAt }) => [
		name,
		accountName ?? '',
		email ?? '',
		localTime(joinedAt),
		localTime(leftAt),
		String(attendanceMinutes(joinedAt, leftAt) ?? ''),
	]));
	const delimiter = usesDecimalComma(language) || inContinentalEurope(timezone) ? ';' : ',';

	return UTF8_BOM + [ attendanceHeader(labels), ...rows ].map((row) => `${row.map(cell).join(delimiter)}\r\n`).join('');
};

export const attendanceFileName = (roomName: string, startedAt: number, extension: string): string =>
	`${roomName.replace(/[\\/:*?"<>|]/g, '_')}-${moment(startedAt).locale('en')
		.format('YYYY-MM-DD-HHmm')}.${extension}`;
