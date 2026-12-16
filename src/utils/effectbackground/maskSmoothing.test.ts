import { describe, expect, it } from 'vitest';
import { MASK_PREVIOUS_RATIO, createMaskSmoother, maskUncertainty } from './maskSmoothing';

describe('maskUncertainty', () => {
	it('is 1 where the model cannot decide and 0 where it is sure', () => {
		expect(maskUncertainty(0.5)).toBe(1);
		expect(maskUncertainty(0)).toBeCloseTo(0, 3);
		expect(maskUncertainty(1)).toBeCloseTo(0, 3);
	});

	it('falls from the middle towards both ends, the same on both sides', () => {
		expect(maskUncertainty(0.4)).toBeGreaterThan(maskUncertainty(0.2));
		expect(maskUncertainty(0.2)).toBeGreaterThan(maskUncertainty(0.05));
		expect(maskUncertainty(0.3)).toBeCloseTo(maskUncertainty(0.7), 10);
	});
});

describe('createMaskSmoother', () => {
	it('takes the first frame as it is', () => {
		const smoother = createMaskSmoother(3);

		expect([ ...smoother.smooth(new Float32Array([ 9, 0.1, 0.5, 0.9 ]), 1) ]).toEqual([ 0.1, 0.5, 0.9 ].map(Math.fround));
	});

	it('follows a sure pixel at once', () => {
		const smoother = createMaskSmoother(1);

		smoother.smooth(new Float32Array([ 0 ]), 0);

		expect(smoother.smooth(new Float32Array([ 1 ]), 0)[0]).toBeCloseTo(1, 3);
	});

	it('holds an unsure pixel towards the previous frame', () => {
		const smoother = createMaskSmoother(1);

		smoother.smooth(new Float32Array([ 1 ]), 0);

		// At 0.5 the new value counts only for what the ratio leaves.
		expect(smoother.smooth(new Float32Array([ 0.5 ]), 0)[0]).toBeCloseTo(0.5 + (0.5 * MASK_PREVIOUS_RATIO), 6);
	});

	it('steadies a pixel that jumps around 0.5', () => {
		const smoother = createMaskSmoother(1);
		const values = [ 0.35, 0.65, 0.35, 0.65, 0.35, 0.65, 0.35, 0.65 ];
		const smoothed = values.map((v) => smoother.smooth(new Float32Array([ v ]), 0)[0]);
		const swing = (list: number[]) => Math.max(...list.slice(4)) - Math.min(...list.slice(4));

		expect(swing(smoothed)).toBeLessThan(swing(values) / 2);
	});
});
