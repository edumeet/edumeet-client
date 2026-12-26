import { describe, expect, it } from 'vitest';
import { nextCamera } from './nextCamera';

const camera = (deviceId: string, label: string, facingMode?: string) => ({ deviceId, label, facingMode, kind: 'videoinput', groupId: '' }) as unknown as MediaDeviceInfo;

describe('nextCamera', () => {
	it('alternates front and back and skips extra back lenses', () => {
		const cameras = [
			camera('f', 'Front Camera'),
			camera('b1', 'Back Camera'),
			camera('b2', 'Back Ultra Wide Camera'),
			camera('b3', 'Back Telephoto Camera')
		];

		expect(nextCamera(cameras, 'f')?.deviceId).toBe('b1');
		expect(nextCamera(cameras, 'b2')?.deviceId).toBe('f');
		expect(nextCamera(cameras, 'b3')?.deviceId).toBe('f');
	});

	it('understands Android labels', () => {
		const cameras = [ camera('0', 'camera2 0, facing back'), camera('1', 'camera2 1, facing front') ];

		expect(nextCamera(cameras, '0')?.deviceId).toBe('1');
		expect(nextCamera(cameras, '1')?.deviceId).toBe('0');
	});

	it('alternates front and back when the labels are translated', () => {
		const cameras = [
			camera('f', 'Frontkamera', 'user'),
			camera('b1', 'Rückseitige Triple-Kamera', 'environment'),
			camera('b2', 'Rückkamera', 'environment'),
			camera('b3', 'Rückseitige Telefotokamera', 'environment')
		];

		expect(nextCamera(cameras, 'f')?.deviceId).toBe('b1');
		expect(nextCamera(cameras, 'b1')?.deviceId).toBe('f');
		expect(nextCamera(cameras, 'b3')?.deviceId).toBe('f');
	});

	it('cycles when the labels say nothing about facing', () => {
		const cameras = [ camera('a', 'USB camera'), camera('b', 'Capture card'), camera('c', '') ];

		expect(nextCamera(cameras, 'a')?.deviceId).toBe('b');
		expect(nextCamera(cameras, 'c')?.deviceId).toBe('a');
		expect(nextCamera(cameras, 'unknown')?.deviceId).toBe('b');
	});

	it('never lands on a camera without facing while front and back alternate on a phone', () => {
		const cameras = [
			camera('1', 'camera 1, facing front'),
			camera('0', 'camera 0, facing back'),
			camera('usb', 'HD Pro Webcam C920')
		];

		expect(nextCamera(cameras, '1')?.deviceId).toBe('0');
		expect(nextCamera(cameras, '0')?.deviceId).toBe('1');
		expect(nextCamera(cameras, 'usb')?.deviceId).toBe('1');
	});

	it('needs two cameras', () => {
		expect(nextCamera([ camera('a', 'Front') ], 'a')).toBeUndefined();
		expect(nextCamera([], undefined)).toBeUndefined();
	});
});
