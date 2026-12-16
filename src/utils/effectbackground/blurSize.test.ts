import { describe, expect, it } from 'vitest';
import { canvasBlurRadius, webglBlurWorkingSize } from './blurSize';

describe('webglBlurWorkingSize', () => {
	it('keeps the default picture at half size, as before', () => {
		expect(webglBlurWorkingSize(640, 360)).toEqual({ width: 320, height: 180 });
	});

	it('gives every landscape size the same short side', () => {
		expect(webglBlurWorkingSize(320, 180)).toEqual({ width: 320, height: 180 });
		expect(webglBlurWorkingSize(1280, 720)).toEqual({ width: 320, height: 180 });
		expect(webglBlurWorkingSize(1920, 1080)).toEqual({ width: 320, height: 180 });
		expect(webglBlurWorkingSize(3840, 2160)).toEqual({ width: 320, height: 180 });
		expect(webglBlurWorkingSize(640, 480)).toEqual({ width: 240, height: 180 });
	});

	it('swaps the sides for a turned picture', () => {
		expect(webglBlurWorkingSize(720, 1280)).toEqual({ width: 180, height: 320 });
	});

	it('gives whole pixels for odd sizes', () => {
		expect(webglBlurWorkingSize(641, 361)).toEqual({ width: 320, height: 180 });
		expect(webglBlurWorkingSize(1279, 719)).toEqual({ width: 320, height: 180 });
	});
});

describe('canvasBlurRadius', () => {
	it('keeps 8 pixels for the default picture', () => {
		expect(canvasBlurRadius(640, 360)).toBe(8);
	});

	it('follows the short side', () => {
		expect(canvasBlurRadius(320, 180)).toBe(4);
		expect(canvasBlurRadius(1280, 720)).toBe(16);
		expect(canvasBlurRadius(1920, 1080)).toBe(24);
		expect(canvasBlurRadius(1080, 1920)).toBe(24);
	});
});
