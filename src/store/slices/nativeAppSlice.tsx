import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { meActions } from './meSlice';
import { roomActions } from './roomSlice';

export interface AppAudioRoute {
	type: number;
}

export interface NativeAppState {
	inApp: boolean;
	appRoutesAudio: boolean;
	audioRoutes: AppAudioRoute[];
	pip: boolean;
	held: boolean;
	mutedBySystem: boolean;
	micOffForCall: boolean;
}

const initialState: NativeAppState = {
	inApp: false,
	appRoutesAudio: false,
	audioRoutes: [],
	pip: false,
	held: false,
	mutedBySystem: false,
	micOffForCall: false
};

const nativeAppSlice = createSlice({
	name: 'nativeApp',
	initialState,
	reducers: {
		setInApp: (state) => {
			state.inApp = true;
		},
		setAppRoutesAudio: (state, action: PayloadAction<boolean>) => {
			state.appRoutesAudio = action.payload;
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
		},
		setMicOffForCall: (state, action: PayloadAction<boolean>) => {
			state.micOffForCall = action.payload;
		}
	},
	extraReducers: (builder) => {
		// Any unmute ends a mute that a headset or car caused, so a later system unmute cannot reopen a mic muted in the page.
		// So does opening the microphone again: the system unmutes it then without the user.
		builder
			.addCase(meActions.setAudioMuted, (state, action) => {
				if (!action.payload) state.mutedBySystem = false;
			})
			.addCase(meActions.setAudioInProgress, (state, action) => {
				if (action.payload) state.mutedBySystem = false;
			})
			.addCase(meActions.setMicEnabled, (state, action) => {
				if (action.payload) state.micOffForCall = false;
			})
			.addCase(roomActions.setState, (state, action) => {
				if (action.payload === 'left') state.micOffForCall = false;
			});
	}
});

export const nativeAppActions = nativeAppSlice.actions;
export default nativeAppSlice;
