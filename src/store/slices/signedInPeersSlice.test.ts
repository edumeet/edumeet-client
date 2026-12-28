import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {} } }));

import signedInPeersSlice, { signedInPeer, signedInPeersActions } from './signedInPeersSlice';
import { roomActions } from './roomSlice';

const reducer = signedInPeersSlice.reducer;
const known = reducer(undefined, signedInPeersActions.update({
	peers: [ { peerId: 'kate' }, { peerId: 'tom', accountName: 'Tom Account' } ],
	removed: [],
}));

describe('signed-in participants', () => {
	it('are kept with the account name, when there is one', () => {
		expect(signedInPeer(known, 'kate')).toEqual({ accountName: undefined });
		expect(signedInPeer(known, 'tom')).toEqual({ accountName: 'Tom Account' });
		expect(signedInPeer(known, 'guest')).toBeUndefined();
	});

	it('gain and lose the account name', () => {
		const named = reducer(known, signedInPeersActions.update({ peers: [ { peerId: 'kate', accountName: 'Kate Account' }, { peerId: 'tom' } ], removed: [] }));

		expect(signedInPeer(named, 'kate')?.accountName).toBe('Kate Account');
		expect(signedInPeer(named, 'tom')?.accountName).toBeUndefined();
	});

	it('go when the server takes them back, and all of them on a new connection or on leaving', () => {
		expect(Object.keys(reducer(known, signedInPeersActions.update({ peers: [], removed: [ 'kate', 'guest' ] })))).toEqual([ 'tom' ]);
		expect(reducer(known, signedInPeersActions.clear())).toEqual({});
		expect(reducer(known, roomActions.setState('left'))).toEqual({});
		expect(reducer(known, roomActions.setState('joined'))).toBe(known);
	});

	it.each([ '__proto__', 'constructor' ])('never hold the peer id %s', (peerId) => {
		const state = reducer(known, signedInPeersActions.update({ peers: [ { peerId, accountName: 'x' } ], removed: [ peerId ] }));

		expect(Object.keys(state)).toEqual([ 'kate', 'tom' ]);
		expect(signedInPeer(state, peerId)).toBeUndefined();
		expect(({} as Record<string, unknown>).accountName).toBeUndefined();
	});
});
