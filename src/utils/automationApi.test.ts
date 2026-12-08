import { describe, expect, it, vi } from 'vitest';

vi.mock('./edumeetConfig', () => ({ default: {} }));
vi.mock('../store/actions/permissionsActions', () => ({
	lock: () => ({ type: 'lock' }),
	unlock: () => ({ type: 'unlock' }),
	promotePeer: (peerId: string) => ({ type: 'promotePeer', peerId }),
	promotePeers: () => ({ type: 'promotePeers' }),
	signInWithToken: (token: string) => ({ type: 'signInWithToken', token }),
	signOutHere: () => ({ type: 'signOutHere' })
}));
vi.mock('../store/actions/roomActions', () => ({ closeMeeting: () => ({ type: 'closeMeeting' }) }));
vi.mock('../store/actions/peerActions', () => ({
	muteAll: () => ({ type: 'muteAll' }),
	stopAllVideo: () => ({ type: 'stopAllVideo' }),
	stopAllScreenshare: () => ({ type: 'stopAllScreenshare' })
}));

import { createAutomationApi } from './automationApi';
import type { RootState } from '../store/store';

const SIGN_IN: { loginEnabled: boolean; managementUrl?: string; sipGatewayUrl?: string } = { loginEnabled: true, managementUrl: 'https://mgmt.example.org', sipGatewayUrl: 'https://sip.example.org/' };

const make = ({
	permissions = [] as string[],
	roomState = 'joined',
	lobby = [] as Array<{ id: string; displayName?: string }>,
	loggedIn = false,
	locked = false,
	signInResult = true,
	config = SIGN_IN
} = {}) => {
	const state = {
		room: { state: roomState },
		permissions: { permissions, loggedIn, locked },
		lobbyPeers: lobby
	} as unknown as RootState;
	const dispatch = vi.fn(async (action: { type: string }) => (action.type === 'signInWithToken' ? signInResult : undefined));

	return { api: createAutomationApi({ dispatch, getState: () => state }, config), dispatch };
};

describe('createAutomationApi', () => {
	it('reports the rights, the lock and the lobby of a moderator', () => {
		const { api } = make({
			permissions: [ 'PROMOTE_PEER', 'CHANGE_ROOM_LOCK' ],
			lobby: [ { id: 'a', displayName: 'Anna' }, { id: 'b' } ],
			loggedIn: true,
			locked: true
		});

		expect(api.state()).toEqual({
			roomState: 'joined',
			signIn: { available: true, signedIn: true, gateway: 'https://sip.example.org' },
			moderator: {
				canPromote: true,
				canLock: true,
				canModerate: false,
				locked: true,
				lobby: [ { id: 'a', name: 'Anna' }, { id: 'b', name: null } ]
			}
		});
	});

	it('offers no sign-in for room systems without a SIP gateway in the config', () => {
		expect(make({ config: { loginEnabled: true, managementUrl: 'https://mgmt.example.org' } }).api.state().signIn).toEqual({ available: false, signedIn: false, gateway: null });
		expect(make({ config: { ...SIGN_IN, sipGatewayUrl: 'http://sip.example.org' } }).api.state().signIn.available).toBe(false);
	});

	it('shows no lobby to a participant who may not admit people, and no sign-in when it is off', () => {
		const { api } = make({ lobby: [ { id: 'a', displayName: 'Anna' } ], config: { loginEnabled: false, managementUrl: 'https://mgmt.example.org' } });

		expect(api.state().moderator.lobby).toEqual([]);
		expect(api.state().signIn.available).toBe(false);
	});

	it('admits a person in the lobby only with the right, in the meeting', async () => {
		const lobby = [ { id: 'a', displayName: 'Anna' } ];

		expect(await make({ lobby }).api.admit('a')).toBe(false);
		expect(await make({ lobby, permissions: [ 'PROMOTE_PEER' ], roomState: 'lobby' }).api.admit('a')).toBe(false);
		expect(await make({ lobby, permissions: [ 'PROMOTE_PEER' ] }).api.admit('nobody')).toBe(false);

		const { api, dispatch } = make({ lobby, permissions: [ 'PROMOTE_PEER' ] });

		expect(await api.admit('a')).toBe(true);
		expect(dispatch).toHaveBeenCalledWith({ type: 'promotePeer', peerId: 'a' });
	});

	it.each([
		[ 'admitAll', 'PROMOTE_PEER', 'promotePeers' ],
		[ 'lock', 'CHANGE_ROOM_LOCK', 'lock' ],
		[ 'unlock', 'CHANGE_ROOM_LOCK', 'unlock' ],
		[ 'closeMeeting', 'MODERATE_ROOM', 'closeMeeting' ],
		[ 'muteAll', 'MODERATE_ROOM', 'muteAll' ],
		[ 'stopAllVideo', 'MODERATE_ROOM', 'stopAllVideo' ],
		[ 'stopAllScreenshare', 'MODERATE_ROOM', 'stopAllScreenshare' ]
	] as const)('%s needs %s', async (name, permission, type) => {
		const without = make();

		expect(await without.api[name]()).toBe(false);
		expect(without.dispatch).not.toHaveBeenCalled();

		const outside = make({ permissions: [ permission ], roomState: 'lobby' });

		expect(await outside.api[name]()).toBe(false);

		const { api, dispatch } = make({ permissions: [ permission ] });

		expect(await api[name]()).toBe(true);
		expect(dispatch).toHaveBeenCalledWith({ type });
	});

	it('signs in with a token only when sign-in is on, and says whether it worked', async () => {
		expect(await make({ config: { loginEnabled: false, managementUrl: 'https://mgmt.example.org' } }).api.signIn('t')).toBe(false);
		expect(await make({ config: { loginEnabled: true, managementUrl: undefined } }).api.signIn('t')).toBe(false);
		expect(await make().api.signIn('')).toBe(false);
		expect(await make({ signInResult: false }).api.signIn('t')).toBe(false);

		const { api, dispatch } = make();

		expect(await api.signIn('t')).toBe(true);
		expect(dispatch).toHaveBeenCalledWith({ type: 'signInWithToken', token: 't' });
	});

	it('signs out on the page', async () => {
		const { api, dispatch } = make({ loggedIn: true });

		expect(await api.signOut()).toBe(true);
		expect(dispatch).toHaveBeenCalledWith({ type: 'signOutHere' });
	});
});
