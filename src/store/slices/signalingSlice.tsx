import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type SignalingConnectionState = 'new' | 'connecting' | 'connected' | 'reconnecting' | 'disconnected';

// What the room server gets in the handshake body and not in the address, which a proxy logs.
// Read again on every (re)connect.
export interface SignalingAuth {
	reconnectKey?: string;
	token?: string;
	meetingToken?: string;
}

export interface SignalingState {
	state: SignalingConnectionState;
	url: string;
	auth: SignalingAuth;
}

const initialState: SignalingState = {
	state: 'new',
	url: 'wss://localhost',
	auth: {},
};

const signalingSlice = createSlice({
	name: 'signaling',
	initialState,
	reducers: {
		connect: ((state) => {
			state.state = 'connecting';
		}),
		connected: ((state) => {
			state.state = 'connected';
		}),
		reconnecting: ((state) => {
			state.state = 'reconnecting';
		}),
		reconnected: ((state) => {
			state.state = 'connected';
		}),
		// The same connection attempt made again, with every listener left in place.
		retry: ((state) => {
			state.state = 'connecting';
		}),
		disconnect: ((state) => {
			state.state = 'disconnected';
		}),
		setUrl: ((state, action: PayloadAction<string>) => {
			state.url = action.payload;
		}),
		setAuth: ((state, action: PayloadAction<SignalingAuth>) => {
			state.auth = action.payload;
		}),
		// The sign-in token a reconnect presents; the other values stay.
		setToken: ((state, action: PayloadAction<string | undefined>) => {
			state.auth = { ...state.auth, token: action.payload };
		}),
	},
});

export const signalingActions = signalingSlice.actions;
export default signalingSlice;