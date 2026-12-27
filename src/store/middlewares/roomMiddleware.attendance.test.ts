import { describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {}, askForMediaOnJoin: true, simulcast: true, simulcastSharing: true, browserWarnings: [] } }));
vi.mock('../../utils/deviceInfo', () => ({ deviceInfo: () => ({ name: 'test', version: '1', platform: 'test' }) }));
vi.mock('../../services/mediaService', () => ({}));
vi.mock('../store', () => ({}));
vi.mock('../selectors', () => ({ isInsertableStreamsSupported: () => false }));
vi.mock('../actions/roomActions', () => ({ joinRoom: vi.fn(), leaveRoom: vi.fn() }));
vi.mock('../actions/meActions', () => ({ setDisplayName: vi.fn(), setPicture: vi.fn() }));
vi.mock('../actions/mediaActions', () => ({ pauseMic: vi.fn(), startExtraVideo: vi.fn(), updateMic: vi.fn(), updateWebcam: vi.fn() }));
vi.mock('../actions/meetingTokenActions', () => ({ meetingTokenRejected: vi.fn() }));
vi.mock('../../components/translated/translatedComponents', () => ({ attendanceNoticeLabel: (days: number) => `kept for ${days} days` }));

import createRoomMiddleware from './roomMiddleware';
import { notificationsActions } from '../slices/notificationsSlice';
import { signalingActions } from '../slices/signalingSlice';
import { roomActions } from '../slices/roomSlice';

type MiddlewareInput = Parameters<typeof createRoomMiddleware>[0];
type ApiInput = Parameters<ReturnType<typeof createRoomMiddleware>>[0];

const enterRoom = (attendanceDays: number | undefined, room: object) => {
	// eslint-disable-next-line no-unused-vars
	let deliver: ((notification: object) => void) | undefined;
	const signalingService = { on: vi.fn((_event, handler) => (deliver = handler)) };
	const getState = () => ({ room, me: {}, settings: {} });
	const actions: Array<{ type?: string } | undefined> = [];
	const dispatch = (action: unknown): unknown => (typeof action === 'function' ? action(dispatch, getState) : actions.push(action as { type: string }));

	createRoomMiddleware({ signalingService, mediaService: { setMonitorAttachments: vi.fn() } } as unknown as MiddlewareInput)({ dispatch, getState } as unknown as ApiInput)(vi.fn())(signalingActions.connect());
	deliver?.({ method: 'roomReady', data: { sessionId: 's', settings: {}, attendanceDays } });

	return { actions, messages: actions.filter((action) => action?.type === notificationsActions.enqueueNotification.type) };
};

describe('roomMiddleware attendance list', () => {
	it('says once on entering that a list is kept', () => {
		const { actions, messages } = enterRoom(180, { state: 'new' });

		expect(messages).toEqual([ notificationsActions.enqueueNotification({ message: 'kept for 180 days', options: { variant: 'info', autoHideDuration: 10_000, style: { maxWidth: 480, flexWrap: 'nowrap' } } }) ]);
		expect(actions).toContainEqual(roomActions.updateRoom({ attendanceDays: 180 }));
	});

	it('does not say it again after a dropped connection', () => {
		expect(enterRoom(180, { state: 'joined', attendanceDays: 180 }).messages).toEqual([]);
	});

	it('says nothing in a room without a list or with an older room server', () => {
		const { actions, messages } = enterRoom(undefined, { state: 'new' });

		expect(messages).toEqual([]);
		expect(actions).toContainEqual(roomActions.setState('joined'));
	});
});
