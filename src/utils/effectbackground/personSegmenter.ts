import { Logger } from '../Logger';
import type { PersonModelChoice } from '../types';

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
// 20 ms is 60% of the time between two frames at 30 frames per second, on the thread that also draws the page.
export const SLOW_MODEL_MS = 20;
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
	// True: the preferred model stays however slow it is (it was asked for by name). A failing one is still given up.
	keepWhenSlow?: boolean;
	now?: () => number;
}

/**
 * One segmenter for the pipelines, in front of two models that give a mask of the same size.
 *
 * - The preferred model can arrive after the effect has started (its first download is large): it takes over then.
 * - While the preferred model runs, its time is measured. When it is too slow (see SLOW_MODEL_MS) or fails, the
 *   fallback takes over, once and for good, and the owner is told (onGiveUp). Chrome runs wasm about twice as slow
 *   while DevTools is open, which can trigger the change on a machine that is otherwise fast enough.
 * - A model that fails gives no picture. Until the fallback is there, and if it never comes, nothing is marked as
 *   person: the whole picture is blurred or replaced. That is better than a frozen picture, and it does not show
 *   the room of someone who asked for it to be hidden.
 *
 * A change happens between two frames, never while a frame is with a model.
 */
// Marks nothing as person.
const createNobodySegmenter = (width: number, height: number): PersonSegmenter => {
	const mask = new Float32Array(width * height);

	return {
		name: 'no model',
		width,
		height,
		segment: async () => mask.fill(0),
		dispose() {},
	};
};

export const createAdaptiveSegmenter = ({
	first,
	firstIsPreferred,
	later,
	createFallback,
	onGiveUp,
	keepWhenSlow = false,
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

	const giveUpPreferred = (failed: boolean): void => {
		watched = undefined;
		onGiveUp?.();
		if (failed) takeOver(createNobodySegmenter(first.width, first.height));
		createFallback()
			.then(takeOver)
			.catch((error) => logger.error('no fallback, staying with %s [error: %o]', (next ?? current).name, error));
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
				giveUpPreferred(true);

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
				if (slowStretches === SLOW_MODEL_STRETCHES && !keepWhenSlow) giveUpPreferred(false);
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

// How long the effect waits for the preferred model before it starts with the fallback. From the browser's cache the
// preferred model is there in well under a second.
export const PREFERRED_START_MS = 3000;

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// eslint-disable-next-line no-unused-vars
type LateHandler = (arrival: Promise<unknown>) => void;

export interface PersonSegmenterOptions {
	// Whether the preferred model can start without a large download.
	isPreferredAtHand: () => Promise<boolean>;
	createPreferred: () => Promise<PersonSegmenter>;
	createFallback: () => Promise<PersonSegmenter>;
	onGiveUp?: () => void;
	// False: do not wait for the preferred model, start with the fallback at once.
	waitForPreferred?: boolean;
	// Told when the preferred model was not there in time, with its arrival: until then the next track should not
	// wait for it again.
	onLate?: LateHandler;
	// See AdaptiveSegmenterOptions.
	keepWhenSlow?: boolean;
	wait?: typeof sleep;
}

/**
 * Starts the effect's segmenter without making the effect wait for the preferred model.
 *
 * - At hand and there within PREFERRED_START_MS: the preferred model from the first frame.
 * - Not at hand: the fallback first. The preferred model is asked for after that, so that the two downloads do not
 *   share the line, and takes over when it arrives.
 * - At hand but not there in time (the question or the load hangs): the fallback first, and the preferred model takes
 *   over if it still arrives. The owner is told (onLate), so that the next track does not wait again.
 * - At hand but it cannot be loaded: the fallback alone.
 */
export const createPersonSegmenter = async ({
	isPreferredAtHand,
	createPreferred,
	createFallback,
	onGiveUp,
	waitForPreferred = true,
	onLate,
	keepWhenSlow,
	wait = sleep,
}: PersonSegmenterOptions): Promise<PersonSegmenter> => {
	let loading: Promise<PersonSegmenter> | undefined;
	let wasLate = false;

	try {
		if (waitForPreferred) {
			const late = wait(PREFERRED_START_MS).then(() => 'late' as const);
			const atHand = await Promise.race([ isPreferredAtHand(), late ]);

			if (atHand === true) {
				loading = createPreferred();

				const first = await Promise.race([ loading, late ]);

				if (first !== 'late') return createAdaptiveSegmenter({ first, firstIsPreferred: true, createFallback, onGiveUp, keepWhenSlow });
			}

			wasLate = atHand === 'late' || Boolean(loading);
			if (wasLate) logger.warn('createPersonSegmenter() the preferred model is not there in time, starting with the fallback');
		}
	} catch (error) {
		logger.warn('createPersonSegmenter() no preferred model, using the fallback [error: %o]', error);

		return createFallback();
	}

	let first: PersonSegmenter;

	try {
		first = await createFallback();
	} catch (error) {
		// Nothing to show the preferred model in: free it when it arrives.
		loading?.then((preferred) => preferred.dispose()).catch(() => {});

		throw error;
	}

	const later = loading ?? createPreferred();

	if (wasLate) onLate?.(later);

	return createAdaptiveSegmenter({ first, firstIsPreferred: false, later, createFallback, onGiveUp, keepWhenSlow });
};

/**
 * Why a camera track gets the fallback without the preferred model being tried, or undefined when it is tried.
 *
 * - Phones and tablets: measured on a 2020 flagship phone, the preferred model took 19% more of the processor in
 *   total (41% more for the effect itself) and the frame rate fell from 28 to 24; slower phones would do worse.
 * - Linux with a touch screen: Chrome on a large Android tablet asks for the desktop site and then looks like a
 *   Linux desktop. A Linux laptop with a touch screen cannot be told apart from it and keeps the fallback too.
 * - An upright picture: the picture is squeezed into the model's wide input, and the preferred model then loses
 *   shoulders or the whole body. The fallback copes with it.
 */
export const reasonForFallbackOnly = ({ choice = 'auto', givenUp, platform, touchLinux, width, height }: {
	// Of the settings. A model that is asked for by name is not second-guessed.
	choice?: PersonModelChoice;
	givenUp: boolean;
	// Of deviceInfo(): mobile, tablet, desktop.
	platform: string;
	// Of isTouchDeviceWithLinuxUserAgent().
	touchLinux: boolean;
	// Of the camera track.
	width?: number;
	height?: number;
}): string | undefined => {
	if (choice === 'selfie') return 'chosen in the settings';
	if (choice === 'pphumanseg') return undefined;
	if (givenUp) return 'the newer model was given up in this page';
	if (platform === 'mobile' || platform === 'tablet') return 'phone or tablet';
	if (touchLinux) return 'Linux with a touch screen';
	if (width && height && height > width) return 'upright picture';

	return undefined;
};

// Which model a track runs and what it costs, for showing it to the person who compares the models.
export interface SegmenterStatus {
	name: string;
	// Average time of one call. Missing right after a model has taken over.
	ms?: number;
}

// eslint-disable-next-line no-unused-vars
type StatusHandler = (status: SegmenterStatus) => void;

export const STATUS_FRAMES = 30;

/**
 * Passes every call on to the segmenter and tells onStatus which model answered: at once when it is another one than
 * before (an adaptive segmenter changes its model while it runs), and after every STATUS_FRAMES calls with the
 * average time. Says nothing after dispose().
 */
export const withStatus = (segmenter: PersonSegmenter, onStatus: StatusHandler, now: () => number = () => performance.now()): PersonSegmenter => {
	let name: string | undefined;
	let frames = 0;
	let totalMs = 0;
	let disposed = false;

	return {
		get name() { return segmenter.name; },
		width: segmenter.width,
		height: segmenter.height,
		async segment(rgba) {
			const start = now();
			const mask = await segmenter.segment(rgba);
			const ms = now() - start;

			if (disposed) return mask;

			if (segmenter.name !== name) {
				// The first call of a model is not typical, so it is not counted.
				name = segmenter.name;
				frames = 0;
				totalMs = 0;
				onStatus({ name });
			} else {
				frames++;
				totalMs += ms;
				if (frames === STATUS_FRAMES) {
					onStatus({ name, ms: totalMs / frames });
					frames = 0;
					totalMs = 0;
				}
			}

			return mask;
		},
		dispose() {
			disposed = true;
			segmenter.dispose();
		},
	};
};
