import { describe, expect, it, vi } from 'vitest';

vi.mock('./edumeetConfig', () => ({ default: { serverHostname: 'rooms.example.edu', productionPort: 443, developmentPort: 8443 } }));

vi.stubGlobal('window', { location: { hostname: 'meet.example.edu' } });

import { getSignalingUrl } from './signalingHelpers';

describe('getSignalingUrl', () => {
	it('names the room server, the peer, the room and the host name of the page', () => {
		const url = new URL(getSignalingUrl('p1', 'board'));

		expect(url.protocol).toBe('wss:');
		expect(url.hostname).toBe('rooms.example.edu');
		expect(Object.fromEntries(url.searchParams)).toEqual({ peerId: 'p1', roomId: 'board', tenantFqdn: 'meet.example.edu' });
	});

	it('has no reconnect key and no token: a proxy logs the address', () => {
		for (const url of [ getSignalingUrl('p1', 'board'), getSignalingUrl('p1', 'board', true, 'recorder', 'sess-1', 'bot-1') ]) {
			const { searchParams } = new URL(url);

			expect(searchParams.has('reconnectKey')).toBe(false);
			expect(searchParams.has('token')).toBe(false);
			expect(searchParams.has('meetingToken')).toBe(false);
			expect(searchParams.has('botToken')).toBe(false);
		}
	});

	it('tells the server about a headless page, and only then', () => {
		expect(new URL(getSignalingUrl('p1', 'board', true)).searchParams.get('headless')).toBe('1');
		expect(getSignalingUrl('p1', 'board', false)).not.toContain('headless');
		expect(getSignalingUrl('p1', 'board')).not.toContain('headless');
	});
	it('carries the bot type for a headless page only', () => {
		expect(new URL(getSignalingUrl('p1', 'board', true, 'recorder')).searchParams.get('botType')).toBe('recorder');
		expect(getSignalingUrl('p1', 'board', false, 'recorder')).not.toContain('botType');
		expect(getSignalingUrl('p1', 'board', true)).not.toContain('botType');
	});
	it('carries the breakout session for a headless page only', () => {
		expect(new URL(getSignalingUrl('p1', 'board', true, 'recorder', 'sess-1')).searchParams.get('session')).toBe('sess-1');
		expect(getSignalingUrl('p1', 'board', false, undefined, 'sess-1')).not.toContain('session');
	});
});
