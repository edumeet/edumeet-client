// Steadies the person mask from frame to frame, as MediaPipe does (SegmentationSmoothingCalculator, with the ratio its
// pose and holistic graphs use). A pixel the model is sure about takes the new value at once, so the mask follows a
// movement without trailing; a pixel near 0.5, where the model hesitates between person and background, leans on the
// previous frame, so the edge of the person stops flickering.
export const MASK_PREVIOUS_RATIO = 0.7;

// How unsure the model is about a person probability p: 1 at 0.5, 0 at 0 and 1. MediaPipe's polynomial fit of the
// squared binary entropy.
export const maskUncertainty = (p: number): number => {
	const t = p - 0.5;
	const x = t * t;
	const certainty = x * (5.68842 + (x * (-0.748699 + (x * (-57.8051 + (x * (291.309 + (x * -624.717))))))));

	return Math.min(1, Math.max(0, 1 - certainty));
};

export const createMaskSmoother = (pixelCount: number, previousRatio = MASK_PREVIOUS_RATIO) => {
	const mask = new Float32Array(pixelCount);
	let first = true;

	return {
		// Smooths the model's output (pixelCount probabilities from offset) into the smoother's own mask and returns it.
		smooth(output: Float32Array, offset: number): Float32Array {
			for (let i = 0; i < pixelCount; i++) {
				const p = output[offset + i];

				mask[i] = first ? p : p + ((mask[i] - p) * maskUncertainty(p) * previousRatio);
			}
			first = false;

			return mask;
		},
	};
};
