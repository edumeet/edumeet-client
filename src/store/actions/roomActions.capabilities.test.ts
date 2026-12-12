import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, browserWarnings: [] } }));
vi.mock('../store', () => ({ fileService: {} }));
vi.mock('./startActions', () => ({ stopListeners: vi.fn() }));
vi.mock('./recordingActions', () => ({ stopRecording: vi.fn() }));
vi.mock('../../components/translated/translatedComponents', () => ({ largeRoomMediaOffLabel: () => 'large room' }));
vi.mock('./mediaActions', () => ({
	updateMic: () => async () => undefined,
	updateWebcam: () => async () => undefined,
	startExtraVideo: () => async () => undefined,
	stopPreviewMic: () => async () => undefined,
	stopPreviewWebcam: () => async () => undefined,
}));

import { joinRoom } from './roomActions';
import { meActions } from '../slices/meSlice';

// The control bar reads these flags from the store, so entering a room has to put them there.
describe('entering a room', () => {
	it('stores what the browser can do', async () => {
		const localCapabilities = { canShareScreen: false, canRecord: false, canTranscribe: false };
		const actions: { type: string; payload?: unknown }[] = [];
		const state = { settings: { displayName: 'Guest' }, me: { sessionId: 's1', audioMuted: false, videoMuted: false } };
		const extra = {
			mediaService: { localCapabilities, previewMicRequest: 0, previewWebcamRequest: 0 },
			signalingService: { sendRequest: vi.fn(async () => ({
				peers: [],
				chatHistory: [],
				fileHistory: [],
				countdownTimer: { isStarted: false },
				drawing: { isEnabled: false, bgColor: '#fff', canvasState: [] },
				breakoutRooms: [],
				locked: false,
				lobbyPeers: [],
			})) },
		};
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const dispatch = (action: any): any => {
			if (typeof action === 'function') return action(dispatch, () => state, extra);
			actions.push(action);

			return action;
		};

		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		await (joinRoom({ fromPrecall: true }) as any)(dispatch, () => state, extra);

		expect(actions.find((a) => a.type === meActions.setLocalCapabilities.type)?.payload).toEqual(localCapabilities);
	});
});
