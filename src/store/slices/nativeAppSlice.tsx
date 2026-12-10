import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { meActions } from './meSlice';

export interface AppAudioRoute {
	type: number;
}

export interface NativeAppState {
	inApp: boolean;
	audioRoutes: AppAudioRoute[];
	pip: boolean;
	held: boolean;
	mutedBySystem: boolean;
}

const initialState: NativeAppState = {
	inApp: false,
	audioRoutes: [],
	pip: false,
	held: false,
	mutedBySystem: false
};

const nativeAppSlice = createSlice({
	name: 'nativeApp',
	initialState,
	reducers: {
		setInApp: (state) => {
			state.inApp = true;
		},
		setAudioRoutes: (state, action: PayloadAction<AppAudioRoute[]>) => {
			state.audioRoutes = action.payload;
		},
		setPip: (state, action: PayloadAction<boolean>) => {
			state.pip = action.payload;
		},
		setHeld: (state, action: PayloadAction<boolean>) => {
			state.held = action.payload;
		},
		setMutedBySystem: (state, action: PayloadAction<boolean>) => {
			state.mutedBySystem = action.payload;
		}
	},
	extraReducers: (builder) => {
		// Any unmute ends a mute that a headset or car caused, so a later system unmute cannot reopen a mic muted in the page.
		builder.addCase(meActions.setAudioMuted, (state, action) => {
			if (!action.payload) state.mutedBySystem = false;
		});
	}
});

export const nativeAppActions = nativeAppSlice.actions;
export default nativeAppSlice;
