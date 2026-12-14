import { describe, expect, it } from 'vitest';
import { inviteUrl, meetingTokenFromUrl, normalizeMeetingToken, roomPath } from './meetingToken';

describe('normalizeMeetingToken', () => {
	it('trims and uppercases a typed token', () => {
		expect(normalizeMeetingToken('  abcdefghjklm ')).toBe('ABCDEFGHJKLM');
	});

	it('treats blank and missing input as no token', () => {
		expect(normalizeMeetingToken('')).toBeUndefined();
		expect(normalizeMeetingToken('   ')).toBeUndefined();
		expect(normalizeMeetingToken(null)).toBeUndefined();
		expect(normalizeMeetingToken(undefined)).toBeUndefined();
	});
});

describe('meetingTokenFromUrl', () => {
	it('reads the token from the room link', () => {
		expect(meetingTokenFromUrl('https://meet.example.edu/board?meetingToken=abcdefghjklm')).toBe('ABCDEFGHJKLM');
	});

	it('is absent on a plain room link', () => {
		expect(meetingTokenFromUrl('https://meet.example.edu/board')).toBeUndefined();
		expect(meetingTokenFromUrl('https://meet.example.edu/board?displayName=Ann')).toBeUndefined();
	});
});

describe('roomPath', () => {
	it('builds the plain path without a token', () => {
		expect(roomPath('board')).toBe('/board');
		expect(roomPath('board', undefined)).toBe('/board');
		expect(roomPath('puch-12-13_a.b~c')).toBe('/puch-12-13_a.b~c');
	});

	it('appends and encodes the token', () => {
		expect(roomPath('board', 'ABCDEFGHJKLM')).toBe('/board?meetingToken=ABCDEFGHJKLM');
		expect(roomPath('board', 'a&b')).toBe('/board?meetingToken=a%26b');
	});

	it('keeps the whole room name in one path segment', () => {
		expect(roomPath('ndai - audyty')).toBe('/ndai%20-%20audyty');
		expect(roomPath('berlińska', 'ABCDEFGHJKLM')).toBe('/berli%C5%84ska?meetingToken=ABCDEFGHJKLM');
		expect(roomPath('a?b#c/d')).toBe('/a%3Fb%23c%2Fd');
		expect(roomPath('50%')).toBe('/50%25');
	});
});

describe('inviteUrl', () => {
	it('keeps only the room address without a meeting token', () => {
		expect(inviteUrl('https://meet.example.org/board?displayName=Alice#x')).toBe('https://meet.example.org/board');
	});

	it('keeps the encoded room path of the page as it is', () => {
		expect(inviteUrl('https://meet.example.org/ndai%20-%20audyty', 'ABCDEFGHJKLM'))
			.toBe('https://meet.example.org/ndai%20-%20audyty?meetingToken=ABCDEFGHJKLM');
	});

	it('adds the meeting token the user joined with, and nothing else from the address', () => {
		expect(inviteUrl('https://meet.example.org/board?displayName=Alice&meetingToken=OLD', 'ABCDEFGHJKLM'))
			.toBe('https://meet.example.org/board?meetingToken=ABCDEFGHJKLM');
	});
});
