import { describe, expect, it } from 'vitest';
import { createMainPersonFilter } from './mainPerson';

// A mask from rows of digits: each digit is a tenth, '#' is 1.
const maskOf = (rows: string[]) => new Float32Array(rows.join('').split('')
	.map((c) => (c === '#' ? 1 : Number(c) / 10)));
const rowsOf = (mask: Float32Array, width: number) => {
	const chars = [ ...mask ].map((v) => (v === 1 ? '#' : String(Math.round(v * 10))));
	const rows: string[] = [];

	for (let i = 0; i < chars.length; i += width) rows.push(chars.slice(i, i + width).join(''));

	return rows;
};
const filterRows = (rows: string[]) => rowsOf(createMainPersonFilter(rows[0].length, rows.length).filter(maskOf(rows)), rows[0].length);

describe('createMainPersonFilter', () => {
	it('keeps a single region with its soft edge', () => {
		const rows = [
			'00000000',
			'03###300',
			'03###300',
			'00000000',
		];

		expect(filterRows(rows)).toEqual(rows);
	});

	it('drops a small region apart from the person, with its soft edge', () => {
		expect(filterRows([
			'000000000000',
			'0####0000330',
			'0####00003#0',
			'0####0000330',
			'0####0000000',
		])).toEqual([
			'000000000000',
			'0####0000000',
			'0####0000000',
			'0####0000000',
			'0####0000000',
		]);
	});

	it('keeps a second region large enough to be a second person', () => {
		const rows = [
			'0000000000',
			'0####00##0',
			'0####00##0',
			'0####00000',
		];

		expect(filterRows(rows)).toEqual(rows);
	});

	it('shares a soft bridge between a kept and a dropped region', () => {
		expect(filterRows([
			'0000000000000',
			'0####3333#000',
			'0####00000000',
			'0####00000000',
			'0####00000000',
		])).toEqual([
			'0000000000000',
			'0####3300000',
			'0####00000000',
			'0####00000000',
			'0####00000000',
		].map((row) => row.padEnd(13, '0')));
	});

	it('drops soft patches that reach no region', () => {
		expect(filterRows([
			'000000000',
			'0###00330',
			'0###00330',
		])).toEqual([
			'000000000',
			'0###00000',
			'0###00000',
		]);
	});

	it('takes pixels that touch at a corner as one region', () => {
		const rows = [
			'#####000',
			'#####000',
			'00000#00',
			'000000#0',
		];

		expect(filterRows(rows)).toEqual(rows);
	});

	it('does not join the end of one row to the start of the next', () => {
		expect(filterRows([
			'0000000#',
			'#0000000',
			'0000000#',
			'0000####',
			'0000####',
			'0000####',
		])).toEqual([
			'00000000',
			'00000000',
			'0000000#',
			'0000####',
			'0000####',
			'0000####',
		]);
	});

	it('leaves a mask without any region as it is', () => {
		const rows = [
			'0000',
			'0340',
			'0000',
		];

		expect(filterRows(rows)).toEqual(rows);
	});

	it('does not change the mask it is given', () => {
		const mask = maskOf([ '##000#', '##0000' ]);
		const before = [ ...mask ];

		createMainPersonFilter(6, 2).filter(mask);

		expect([ ...mask ]).toEqual(before);
	});
});
