import type { AppDispatch, RootState } from '../store/store';
import { leaveRoom } from '../store/actions/roomActions';
import { pauseMic, resumeMic, stopMic, toggleMic, toggleWebcam } from '../store/actions/mediaActions';
import { AppAudioRoute, nativeAppActions } from '../store/slices/nativeAppSlice';
import { meActions } from '../store/slices/meSlice';
import edumeetConfig from './edumeetConfig';
import { Logger } from './Logger';

const logger = new Logger('NativeApp');

/* eslint-disable no-unused-vars */
interface NativeBridge {
	postMessage: (message: string) => void;
	addEventListener: (type: 'message', listener: (event: MessageEvent<string>) => void) => void;
}
/* eslint-enable no-unused-vars */

declare global {
	interface Window {
		edumeetNative?: NativeBridge;
	}
}

type AppMessage = Record<string, unknown>;

export const nativeBridge = (): NativeBridge | undefined =>
	(typeof window === 'undefined' ? undefined : window.edumeetNative);

export const sendToApp = (message: AppMessage): void => {
	const bridge = nativeBridge();

	if (!bridge) return;

	try {
		bridge.postMessage(JSON.stringify(message));
	} catch (error) {
		logger.warn('sendToApp() failed [error:%o]', error);
	}
};

export const callStateMessage = (state: RootState): AppMessage => ({
	type: 'callState',
	state: state.room.state === 'joined' ? 'joined' : state.room.state === 'lobby' ? 'lobby' : 'idle',
	mic: state.me.micEnabled && !state.me.audioMuted,
	cam: state.me.webcamEnabled
});

// The theme background is usually a CSS gradient; its first colour is close enough for the system bars.
export const themeBackgroundColor = (): string | undefined =>
	/#[0-9a-fA-F]{6}\b/.exec(String(edumeetConfig.theme?.background ?? ''))?.[0];

const toRoute = (value: unknown): AppAudioRoute | undefined => {
	if (!value || typeof value !== 'object') return undefined;

	const { type } = value as AppMessage;

	return typeof type === 'number' ? { type } : undefined;
};

export const handleAppMessage = (message: AppMessage, dispatch: AppDispatch, getState: () => RootState): void => {
	switch (message.type) {
		case 'appInfo': {
			const background = themeBackgroundColor();

			dispatch(nativeAppActions.setInApp());
			dispatch(nativeAppActions.setAppRoutesAudio(Array.isArray(message.features) && message.features.includes('audioRoutes')));
			if (background) sendToApp({ type: 'theme', background });
			break;
		}
		case 'audioRoutes': {
			const available = Array.isArray(message.available)
				? message.available.map(toRoute).filter((route): route is AppAudioRoute => Boolean(route))
				: [];

			dispatch(nativeAppActions.setAudioRoutes(available));
			break;
		}
		case 'action': {
			if (message.action === 'toggleMic') dispatch(toggleMic());
			else if (message.action === 'toggleCam') dispatch(toggleWebcam());
			else if (message.action === 'leave') dispatch(leaveRoom());
			break;
		}
		case 'pip': {
			dispatch(nativeAppActions.setPip(message.active === true));
			break;
		}
		case 'hold': {
			const held = message.held === true;
			const { micEnabled, audioMuted, lostAudio } = getState().me;

			dispatch(nativeAppActions.setHeld(held));
			// The phone call needs the microphone, so an open one is closed, also a muted one. It stays off after
			// the phone call: the meeting must not hear the room unannounced. A microphone that was on gets a note
			// (PhoneCallNote) instead. In the lobby the mic is not open yet, so the join must not open it.
			if (held && (micEnabled || lostAudio)) {
				if (!audioMuted || lostAudio) dispatch(nativeAppActions.setMicOffForCall(true));
				dispatch(stopMic());
			} else if (held && !audioMuted) {
				dispatch(meActions.setAudioMuted(true));
			}
			break;
		}
		case 'systemMute': {
			const { micEnabled, audioMuted } = getState().me;
			const { held, mutedBySystem } = getState().nativeApp;

			if (!micEnabled) break;
			if (message.muted === true && !audioMuted) {
				dispatch(pauseMic());
				dispatch(nativeAppActions.setMutedBySystem(true));
			} else if (message.muted === false && audioMuted && mutedBySystem && !held) {
				dispatch(resumeMic());
			}
			break;
		}
	}
};

export const listenToApp = (dispatch: AppDispatch, getState: () => RootState): void => {
	const bridge = nativeBridge();

	if (!bridge) return;

	const onMessage = (event: MessageEvent<string>): void => {
		try {
			const message: unknown = JSON.parse(event.data);

			if (message && typeof message === 'object') handleAppMessage(message as AppMessage, dispatch, getState);
		} catch (error) {
			logger.warn('bad message from the app [error:%o]', error);
		}
	};

	bridge.addEventListener('message', onMessage);

	sendToApp({ type: 'hello' });
};
