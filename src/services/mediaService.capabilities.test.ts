import EventEmitter from 'events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SignalingService } from './signalingService';

import { MediaService } from './mediaService';

vi.mock('@observertc/client-monitor-js', () => ({}));
vi.mock('../store/store', () => ({}));
vi.mock('../utils/edumeetConfig', () => ({ default: { theme: {} } }));

const capabilities = (mediaDevices: object) => {
	vi.stubGlobal('navigator', { mediaDevices });
	vi.stubGlobal('MediaRecorder', class {});
	vi.stubGlobal('window', {});
	const signalingService = Object.assign(new EventEmitter(), { notify: vi.fn(), sendRequest: vi.fn() });

	return new MediaService({ signalingService: signalingService as unknown as SignalingService }).localCapabilities;
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('local capabilities', () => {
	it('offers screen sharing and recording where the browser can capture the screen', () => {
		expect(capabilities({ getDisplayMedia: vi.fn() })).toMatchObject({ canShareScreen: true, canRecord: true });
	});

	it('offers neither where it cannot, as in mobile browsers', () => {
		expect(capabilities({})).toMatchObject({ canShareScreen: false, canRecord: false });
	});
});
