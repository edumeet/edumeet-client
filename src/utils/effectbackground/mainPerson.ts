// The model also marks things that are no person: a screen on a poster, a projector on the table. They are nearly
// always apart from the real person, so keep the largest region of the mask, and any other region large enough to be a
// second person, and drop the rest.

// A pixel above this belongs to a region.
const REGION_THRESHOLD = 0.5;

// The soft fringe around a region, down to this value, goes with the region: kept or dropped with it. Without it the
// fringe of a dropped region would stay as a ghost in the Canvas pipeline, which shows mask values as they are.
const FRINGE_THRESHOLD = 0.1;

// Another region is kept from this share of the largest one. What the model marked by mistake in our test clips reached
// about a tenth of the person; a second person further back who is smaller than this share is blurred.
export const SECOND_REGION_MIN_SHARE = 0.25;

export const createMainPersonFilter = (width: number, height: number) => {
	const pixelCount = width * height;
	const region = new Int32Array(pixelCount);
	const queue = new Int32Array(pixelCount);
	const filtered = new Float32Array(pixelCount);
	let sizes: number[] = [];

	// Adds the neighbours of pixel i (also the diagonal ones) that are above the threshold and in no region yet.
	const spread = (mask: Float32Array, i: number, threshold: number, tail: number): number => {
		const x = i % width;
		const y = (i - x) / width;

		for (let ny = Math.max(0, y - 1); ny <= Math.min(height - 1, y + 1); ny++) {
			for (let nx = Math.max(0, x - 1); nx <= Math.min(width - 1, x + 1); nx++) {
				const j = (ny * width) + nx;

				if (region[j] === 0 && mask[j] > threshold) {
					region[j] = region[i];
					queue[tail++] = j;
				}
			}
		}

		return tail;
	};

	return {
		// Returns the mask without the regions that are no person, in the filter's own buffer; the mask is not changed.
		filter(mask: Float32Array): Float32Array {
			region.fill(0);
			sizes = [ 0 ];

			let tail = 0;

			// The regions: pixels above the threshold that touch each other. All their pixels end up in the queue.
			for (let start = 0; start < pixelCount; start++) {
				if (region[start] !== 0 || mask[start] <= REGION_THRESHOLD) continue;

				const first = tail;

				region[start] = sizes.length;
				queue[tail++] = start;

				for (let head = first; head < tail; head++) tail = spread(mask, queue[head], REGION_THRESHOLD, tail);

				sizes.push(tail - first);
			}

			const largest = Math.max(...sizes);

			// Nobody in the picture: nothing to tell apart.
			if (largest === 0) return mask;

			// The fringes: every region grows into the soft pixels around it, all at the same pace, so a soft bridge
			// between two regions is shared between them.
			for (let head = 0; head < tail; head++) tail = spread(mask, queue[head], FRINGE_THRESHOLD, tail);

			for (let i = 0; i < pixelCount; i++) {
				const kept = region[i] !== 0 && sizes[region[i]] >= largest * SECOND_REGION_MIN_SHARE;

				// Soft pixels that reach no region belong to no person either.
				filtered[i] = kept || mask[i] <= FRINGE_THRESHOLD ? mask[i] : 0;
			}

			return filtered;
		},
	};
};
