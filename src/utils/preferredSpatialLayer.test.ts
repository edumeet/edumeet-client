import { describe, expect, it } from 'vitest';
import { preferredSpatialLayer } from './preferredSpatialLayer';

describe('preferred spatial layer', () => {
	it('keeps the thresholds on a screen with density 1', () => {
		expect(preferredSpatialLayer(479, 1)).toBe(0);
		expect(preferredSpatialLayer(480, 1)).toBe(1);
		expect(preferredSpatialLayer(959, 1)).toBe(1);
		expect(preferredSpatialLayer(960, 1)).toBe(2);
	});

	it('counts the screen pixels of a tile on denser screens', () => {
		expect(preferredSpatialLayer(400, 1.5)).toBe(1);
		expect(preferredSpatialLayer(640, 1.5)).toBe(2);
		expect(preferredSpatialLayer(240, 2)).toBe(1);
		expect(preferredSpatialLayer(480, 2)).toBe(2);
	});

	it('counts a density above 2 as 2', () => {
		expect(preferredSpatialLayer(401, 2.625)).toBe(1);
		expect(preferredSpatialLayer(239, 3)).toBe(0);
	});

	it('treats a missing or low density as 1', () => {
		expect(preferredSpatialLayer(400, 0)).toBe(0);
		expect(preferredSpatialLayer(500, 0.5)).toBe(1);
	});
});
