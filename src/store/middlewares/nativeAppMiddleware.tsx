import { Middleware } from '@reduxjs/toolkit';
import type { RootState } from '../store';
import { callStateMessage, nativeBridge, sendToApp } from '../../utils/nativeApp';

const createNativeAppMiddleware = (): Middleware => {
	let lastCallState = '';

	const middleware: Middleware = ({ getState }) => (next) => (action) => {
		const result = next(action);

		if (!nativeBridge()) return result;

		const message = callStateMessage(getState() as RootState);
		const serialized = JSON.stringify(message);

		if (serialized !== lastCallState) {
			lastCallState = serialized;
			sendToApp(message);
		}

		return result;
	};

	return middleware;
};

export default createNativeAppMiddleware;
