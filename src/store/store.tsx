import {
	configureStore,
	combineReducers,
	ThunkAction,
	Action,
} from '@reduxjs/toolkit';
import * as Redux from 'redux';
import { createLogger } from 'redux-logger';
import {
	persistStore,
	persistReducer,
	FLUSH,
	REHYDRATE,
	PAUSE,
	PERSIST,
	PURGE,
	REGISTER,
} from 'redux-persist';
import storage from 'redux-persist/lib/storage';
import autoMergeLevel2 from 'redux-persist/lib/stateReconciler/autoMergeLevel2';
import { MediaService } from '../services/mediaService';
import { SignalingService } from '../services/signalingService';
import createMediaMiddleware from './middlewares/mediaMiddleware';
import createSignalingMiddleware from './middlewares/signalingMiddleware';
import createRoomMiddleware from './middlewares/roomMiddleware';
import createFilesharingMiddleware from './middlewares/filesharingMiddleware';
import createPeerMiddleware from './middlewares/peerMiddleware';
import createPermissionsMiddleware from './middlewares/permissionsMiddleware';
import createChatMiddleware from './middlewares/chatMiddleware';
import createNotificationMiddleware from './middlewares/notificationMiddleware';
import createCountdownTimerMiddleware from './middlewares/countdownTimerMiddleware';
import createDrawingMiddleware from './middlewares/drawingMiddleware';
import createMlsMiddleware from './middlewares/mlsMiddleware';
import createNativeAppMiddleware from './middlewares/nativeAppMiddleware';
import roomSlice from './slices/roomSlice';
import botJobsSlice from './slices/botJobsSlice';
import meSlice from './slices/meSlice';
import consumersSlice from './slices/consumersSlice';
import signalingSlice from './slices/signalingSlice';
import permissionsSlice from './slices/permissionsSlice';
import managementSlice from './slices/managementSlice';
import lobbyPeersSlice from './slices/lobbyPeersSlice';
import settingsSlice from './slices/settingsSlice';
import peersSlice from './slices/peersSlice';
import signedInPeersSlice from './slices/signedInPeersSlice';
import notificationsSlice from './slices/notificationsSlice';
import uiSlice from './slices/uiSlice';
import drawingSlice from './slices/drawingSlice';
import { EdumeetConfig } from '../utils/types';
import edumeetConfig from '../utils/edumeetConfig';
import { createContext } from 'react';
import { DeviceService } from '../services/deviceService';
import { FileService } from '../services/fileService';
import roomSessionsSlice from './slices/roomSessionsSlice';
import e2eeSlice from './slices/e2eeSlice';
import directMessagesSlice from './slices/directMessagesSlice';
import nativeAppSlice from './slices/nativeAppSlice';
import type { Application } from '@feathersjs/feathers/lib';
import { EffectsService } from '../services/effectsService';
import { ClientMonitor } from '@observertc/client-monitor-js';
import createEffectsMiddleware from './middlewares/effectsMiddleware';
import { ClientImageService } from '../services/clientImageService';
import { E2eeService } from '../services/e2eeService';

declare global {
	interface Window {
		mediaService: MediaService;
		signalingService: SignalingService;
		deviceService: DeviceService;
		fileService: FileService;
		managementService: Promise<Application>;
		effectsService: EffectsService;
	}
}

export interface MiddlewareOptions {
	mediaService: MediaService;
	effectsService: EffectsService;
	fileService: FileService;
	clientImageService: ClientImageService;
	deviceService: DeviceService;
	signalingService: SignalingService;
	managementService: Promise<Application>;
	e2eeService: E2eeService;
	config: EdumeetConfig;
}

const persistConfig = {
	key: 'edumeetRoot',
	storage,
	stateReconciler: autoMergeLevel2,
	whitelist: [ 'settings' ]
};
const monitor = edumeetConfig.clientMonitor ? new ClientMonitor(edumeetConfig.clientMonitor) : undefined;
const signalingService = new SignalingService();
const deviceService = new DeviceService();
const managementService = (async () => {
	const { feathers } = await import('@feathersjs/feathers/lib');
	const { default: rest } = await import('@feathersjs/rest-client');
	const { default: authentication } = await import('@feathersjs/authentication-client');

	return feathers()
		.configure(rest(edumeetConfig.managementUrl).fetch(window.fetch.bind(window)))
		.configure(authentication());
})() as Promise<Application>;

export const e2eeService = new E2eeService();
export const mediaService = new MediaService({ signalingService }, monitor);
mediaService.e2eeService = e2eeService;
export const fileService = new FileService();
export const clientImageService = new ClientImageService();
const effectsService = new EffectsService();

/**
 * The entire App is wrapped in this context, so that all
 * components can access the mediaService and the fileService.
 *
 * @see VideoView.tsx for an example.
 */
export const ServiceContext = createContext<{
	mediaService: MediaService,
	fileService: FileService
}>({ mediaService, fileService });

const middlewareOptions = {
	config: edumeetConfig,
	mediaService,
	fileService,
	clientImageService,
	deviceService,
	signalingService,
	managementService,
	effectsService,
	e2eeService
};

const reducer = combineReducers({
	botJobs: botJobsSlice.reducer,
	consumers: consumersSlice.reducer,
	directMessages: directMessagesSlice.reducer,
	notifications: notificationsSlice.reducer,
	lobbyPeers: lobbyPeersSlice.reducer,
	me: meSlice.reducer,
	nativeApp: nativeAppSlice.reducer,
	peers: peersSlice.reducer,
	permissions: permissionsSlice.reducer,
	management: managementSlice.reducer,
	room: roomSlice.reducer,
	roomSessions: roomSessionsSlice.reducer,
	e2ee: e2eeSlice.reducer,
	settings: settingsSlice.reducer,
	signaling: signalingSlice.reducer,
	signedInPeers: signedInPeersSlice.reducer,
	ui: uiSlice.reducer,
	drawing: drawingSlice.reducer
});

const pReducer = persistReducer<RootState>(persistConfig, reducer);

export const store = configureStore({
	reducer: pReducer,
	middleware: (getDefaultMiddleware) =>
		getDefaultMiddleware({
			serializableCheck: {
				ignoredActions: [ FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER ],
			},
			thunk: {
				extraArgument: middlewareOptions
			}
		}).concat(
			createSignalingMiddleware(middlewareOptions),
			createMediaMiddleware(middlewareOptions),
			createPeerMiddleware(middlewareOptions),
			createChatMiddleware(middlewareOptions),
			createFilesharingMiddleware(middlewareOptions),
			createPermissionsMiddleware(middlewareOptions),
			createRoomMiddleware(middlewareOptions),
			createNotificationMiddleware(middlewareOptions),
			createEffectsMiddleware(middlewareOptions),
			createCountdownTimerMiddleware(middlewareOptions),
			createDrawingMiddleware(middlewareOptions),
			createMlsMiddleware(middlewareOptions),
			createNativeAppMiddleware(),
			...(edumeetConfig.reduxLoggingEnabled ? [ createLogger({
				duration: true,
				timestamp: false,
				level: 'log',
				logErrors: true
			}) as Redux.Middleware ] : []))
});

export const persistor = persistStore(store);
export type AppDispatch = typeof store.dispatch;
export type RootState = ReturnType<typeof reducer>;
export type AppThunk<ReturnType = void> = ThunkAction<
	ReturnType,
	RootState,
	MiddlewareOptions,
	Action<string>
>;

window.mediaService = mediaService;
window.signalingService = signalingService;
window.deviceService = deviceService;
window.fileService = fileService;
window.managementService = managementService;
window.effectsService = effectsService;
