import { Logger } from '../Logger';

const logger = new Logger('personSegmenter');

/**
 * Finds the person in the camera picture. The pipelines give it the picture at the model's size and get the
 * probability of "person" for every pixel back; which model and which runtime does the work is this file's business.
 */
export interface PersonSegmenter {
	readonly name: string;
	readonly width: number;
	readonly height: number;
	// rgba: width x height pixels, four bytes each. The returned mask (width x height) is valid until the next call.
	// eslint-disable-next-line no-unused-vars
	segment(rgba: Uint8Array | Uint8ClampedArray): Promise<Float32Array>;
	dispose(): void;
}

// Both models take the picture as red, green, blue in 0..1, row by row.
export const fillModelInput = (rgba: Uint8Array | Uint8ClampedArray, input: Float32Array, offset: number, pixelCount: number): void => {
	for (let i = 0; i < pixelCount; i++) {
		const from = i * 4;
		const to = offset + (i * 3);

		input[to] = rgba[from] / 255;
		input[to + 1] = rgba[from + 1] / 255;
		input[to + 2] = rgba[from + 2] / 255;
	}
};

// The newer model costs about three times the old one. On a machine where it takes most of the time between two
// camera frames, the old model gives the better picture: slower frames are worse than a rougher mask.
// Too slow means: more than SLOW_MODEL_MS per frame on average, for SLOW_MODEL_STRETCHES stretches of SLOW_MODEL_FRAMES
// frames in a row (6 seconds at 30 frames per second). One busy moment, such as joining a room, does not count.
export const SLOW_MODEL_MS = 25;
export const SLOW_MODEL_FRAMES = 90;
export const SLOW_MODEL_STRETCHES = 2;
// The first calls are slower than the rest (the browser is still compiling the wasm).
export const SLOW_MODEL_WARMUP_FRAMES = 30;

export interface AdaptiveSegmenterOptions {
	// Runs from the first frame.
	first: PersonSegmenter;
	// True when first is the preferred model. False when it is the fallback, started because the preferred model was
	// not there in time.
	firstIsPreferred: boolean;
	// The preferred model, still on its way: it takes over when it arrives.
	later?: Promise<PersonSegmenter>;
	createFallback: () => Promise<PersonSegmenter>;
	// Told when the preferred model is given up, too slow or failing: the next track need not try it again.
	onGiveUp?: () => void;
	now?: () => number;
}

/**
 * One segmenter for the pipelines, in front of two models that give a mask of the same size.
 *
 * - The preferred model can arrive after the effect has started (its first download is large): it takes over then.
 * - While the preferred model runs, its time is measured. When it is too slow (see SLOW_MODEL_MS) or fails, the
 *   fallback takes over, once and for good, and the owner is told (onGiveUp). Chrome runs wasm about twice as slow while DevTools is open, which can
 *   trigger the change on a machine that is otherwise fast enough.
 *
 * A change happens between two frames, never while a frame is with a model.
 */
export const createAdaptiveSegmenter = ({
	first,
	firstIsPreferred,
	later,
	createFallback,
	onGiveUp,
	now = () => performance.now(),
}: AdaptiveSegmenterOptions): PersonSegmenter => {
	let current = first;
	// Takes over at the start of the next frame.
	let next: PersonSegmenter | undefined;
	// The preferred model while it is being measured.
	let watched = firstIsPreferred ? first : undefined;
	let frames = 0;
	let totalMs = 0;
	let slowStretches = 0;
	let reported = false;
	let disposed = false;

	const takeOver = (segmenter: PersonSegmenter): void => {
		if (disposed || segmenter.width !== first.width || segmenter.height !== first.height) return segmenter.dispose();

		next?.dispose();
		next = segmenter;
	};

	const giveUpPreferred = (): void => {
		watched = undefined;
		onGiveUp?.();
		createFallback()
			.then(takeOver)
			.catch((error) => logger.error('no fallback, staying with %s [error: %o]', current.name, error));
	};

	later?.then((preferred) => {
		watched = preferred;
		takeOver(preferred);
	}).catch((error) => logger.warn('staying with %s [error: %o]', current.name, error));

	return {
		get name() { return current.name; },
		width: first.width,
		height: first.height,
		async segment(rgba) {
			if (next) {
				const previous = current;

				current = next;
				next = undefined;
				previous.dispose();
				frames = 0;
				totalMs = 0;
				slowStretches = 0;
				logger.debug('changed to %s', current.name);
			}

			if (current !== watched) return current.segment(rgba);

			const start = now();
			let mask: Float32Array;

			try {
				mask = await current.segment(rgba);
			} catch (error) {
				giveUpPreferred();

				throw error;
			}

			frames++;
			if (frames > SLOW_MODEL_WARMUP_FRAMES) totalMs += now() - start;
			if (frames === SLOW_MODEL_WARMUP_FRAMES + SLOW_MODEL_FRAMES) {
				const averageMs = totalMs / SLOW_MODEL_FRAMES;

				const slow = averageMs > SLOW_MODEL_MS;

				if (!reported || slow) logger.debug('%s takes %s ms per frame', current.name, averageMs.toFixed(1));
				reported = true;
				slowStretches = slow ? slowStretches + 1 : 0;
				if (slowStretches === SLOW_MODEL_STRETCHES) giveUpPreferred();
				frames = SLOW_MODEL_WARMUP_FRAMES;
				totalMs = 0;
			}

			return mask;
		},
		dispose() {
			disposed = true;
			current.dispose();
			next?.dispose();
			next = undefined;
		},
	};
};
