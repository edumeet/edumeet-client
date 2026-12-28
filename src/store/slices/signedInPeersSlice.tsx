import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { isSafeId } from './peersSlice';
import { roomActions } from './roomSlice';

export interface SignedInPeer {
	accountName?: string;
}

export type SignedInPeersState = Record<string, SignedInPeer>;

interface SignedInPeersUpdate {
	peers: Array<{ peerId: string; accountName?: string }>;
	removed: string[];
}

const initialState: SignedInPeersState = {};

export const signedInPeer = (state: SignedInPeersState, peerId: string): SignedInPeer | undefined =>
	(Object.hasOwn(state, peerId) ? state[peerId] : undefined);

const signedInPeersSlice = createSlice({
	name: 'signedInPeers',
	initialState,
	reducers: {
		update: ((state, action: PayloadAction<SignedInPeersUpdate>) => {
			for (const peerId of action.payload.removed) {
				if (signedInPeer(state, peerId)) delete state[peerId];
			}
			for (const { peerId, accountName } of action.payload.peers) {
				if (isSafeId(peerId)) state[peerId] = { accountName };
			}
		}),
		clear: (() => initialState),
	},
	extraReducers: (builder) => {
		builder
			.addCase(roomActions.setState, (state, action) => {
				if (action.payload === 'left') return initialState;

				return state;
			});
	}
});

export const signedInPeersActions = signedInPeersSlice.actions;
export default signedInPeersSlice;
