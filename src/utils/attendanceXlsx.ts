import { strToU8, zipSync } from 'fflate';
import { attendanceHeader, AttendanceLabels, attendanceMinutes } from './attendanceCsv';
import { AttendanceList } from './types';

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const SHEET_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const PACKAGE_NS = 'http://schemas.openxmlformats.org/package/2006';
const OFFICE_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PART_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const HEADER_STYLE = 1;
const DATE_STYLE = 2;
const COLUMN_STYLES = [ 0, 0, 0, DATE_STYLE, DATE_STYLE, 0 ];

const CONTENT_TYPES = `${XML}<Types xmlns="${PACKAGE_NS}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${PART_TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${PART_TYPE}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${PART_TYPE}.styles+xml"/></Types>`;
const PACKAGE_RELS = `${XML}<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${OFFICE_NS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
const WORKBOOK_RELS = `${XML}<Relationships xmlns="${PACKAGE_NS}/relationships"><Relationship Id="rId1" Type="${OFFICE_NS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${OFFICE_NS}/styles" Target="styles.xml"/></Relationships>`;
const STYLES = `${XML}<styleSheet xmlns="${SHEET_NS}"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd\\ hh:mm:ss"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

type Value = string | number | null;

const escapeXml = (value: string): string => value
	.replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, '')
	.replace(/&/g, '&amp;')
	.replace(/</g, '&lt;')
	.replace(/>/g, '&gt;')
	.replace(/"/g, '&quot;');

const localDate = (ms: number | null): number | null => (ms === null ? null :
	((Math.floor(ms / 1000) - (new Date(ms).getTimezoneOffset() * 60)) / 86_400) + 25_569);

const cell = (value: Value, reference: string, style: number): string => {
	if (value === null) return '';
	if (typeof value === 'number') return `<c r="${reference}" s="${style}"><v>${value}</v></c>`;

	return `<c r="${reference}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
};

const sheet = (rows: Value[][]): string => {
	const data = rows.map((values, row) => {
		const cells = values.map((value, column) =>
			cell(value, `${'ABCDEF'[column]}${row + 1}`, row === 0 ? HEADER_STYLE : COLUMN_STYLES[column]));

		return `<row r="${row + 1}">${cells.join('')}</row>`;
	});

	return `${XML}<worksheet xmlns="${SHEET_NS}"><cols><col min="1" max="5" width="28" customWidth="1"/></cols><sheetData>${data.join('')}</sheetData></worksheet>`;
};

export const attendanceXlsx = (list: AttendanceList, labels: AttendanceLabels, sheetName: string): Uint8Array<ArrayBuffer> => {
	const rows = (list.people ?? []).flatMap(({ name, accountName, email, stays }) => stays.map(({ joinedAt, leftAt }) =>
		[ name, accountName, email, localDate(joinedAt), localDate(leftAt), attendanceMinutes(joinedAt, leftAt) ]));

	return zipSync({
		'[Content_Types].xml': strToU8(CONTENT_TYPES),
		'_rels/.rels': strToU8(PACKAGE_RELS),
		'xl/workbook.xml': strToU8(`${XML}<workbook xmlns="${SHEET_NS}" xmlns:r="${OFFICE_NS}"><sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`),
		'xl/_rels/workbook.xml.rels': strToU8(WORKBOOK_RELS),
		'xl/styles.xml': strToU8(STYLES),
		'xl/worksheets/sheet1.xml': strToU8(sheet([ attendanceHeader(labels), ...rows ])),
	});
};
