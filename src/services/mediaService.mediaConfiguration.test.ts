import EventEmitter from 'events';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SignalingService } from './signalingService';

import { MediaService } from './mediaService';

// eslint-disable-next-line no-unused-vars
type Finish = (error?: Error) => void;

const device = vi.hoisted(() => ({ loads: 0, finish: [] as Finish[] }));

vi.mock('@observertc/client-monitor-js', () => ({}));
vi.mock('../store/store', () => ({ fileService: { reinitWithIceServers: vi.fn() } }));
vi.mock('../utils/edumeetConfig', () => ({ default: { theme: {} } }));
vi.mock('mediasoup-client', () => ({
	// Like mediasoup-client: a load after the device has loaded fails, a second load while one runs starts over and
	// takes the full time again.
	Device: class {
		loaded = false;
		recvRtpCapabilities = { codecs: [ 'opus' ] };

		async load(): Promise<void> {
			if (this.loaded) throw Object.assign(new Error('already loaded'), { name: 'InvalidStateError' });
			device.loads++;
			await new Promise<void>((resolve, reject) => device.finish.push((error) => (error ? reject(error) : resolve())));
			this.loaded = true;
		}
	}
}));

const setup = () => {
	vi.stubGlobal('window', { location: { href: 'https://meet.example/room' } });
	const signalingService = Object.assign(new EventEmitter(), { notify: vi.fn(), sendRequest: vi.fn() });
	const mediaService = new MediaService({ signalingService: signalingService as unknown as SignalingService });

	mediaService.init();

	const request = () => {
		const answer = { respond: vi.fn(), reject: vi.fn() };

		signalingService.emit('request', { method: 'mediaConfiguration', data: { routerRtpCapabilities: {}, iceServers: [] } }, answer.respond, answer.reject);

		return answer;
	};

	return { mediaService, request };
};
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
	device.loads = 0;
	device.finish = [];
	vi.unstubAllGlobals();
});

describe('mediaConfiguration', () => {
	it('answers a request the room server repeats while the device still loads, with one load', async () => {
		const { request } = setup();
		const first = request();

		await settle();
		const repeated = request();

		await settle();
		device.finish[0]();
		await settle();

		expect(device.loads).toBe(1);
		for (const answer of [ first, repeated ]) {
			expect(answer.respond).toHaveBeenCalledWith({ rtpCapabilities: { codecs: [ 'opus' ] } });
			expect(answer.reject).not.toHaveBeenCalled();
		}
	});

	it('answers a request after the device has loaded without loading again', async () => {
		const { request } = setup();

		request();
		await settle();
		device.finish[0]();
		await settle();
		const later = request();

		await settle();

		expect(device.loads).toBe(1);
		expect(later.respond).toHaveBeenCalledWith({ rtpCapabilities: { codecs: [ 'opus' ] } });
	});

	it('loads again on the next request when a load failed', async () => {
		const { request } = setup();
		const failed = request();

		await settle();
		device.finish[0](new Error('load failed'));
		await settle();
		const retried = request();

		await settle();
		device.finish[1]();
		await settle();

		expect(failed.reject).toHaveBeenCalled();
		expect(device.loads).toBe(2);
		expect(retried.respond).toHaveBeenCalledWith({ rtpCapabilities: { codecs: [ 'opus' ] } });
	});
});
