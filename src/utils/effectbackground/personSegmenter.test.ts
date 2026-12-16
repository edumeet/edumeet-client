import { describe, expect, it } from 'vitest';
import {
	PersonSegmenter,
	SLOW_MODEL_FRAMES,
	SLOW_MODEL_MS,
	SLOW_MODEL_STRETCHES,
	SLOW_MODEL_WARMUP_FRAMES,
	createAdaptiveSegmenter,
	fillModelInput,
} from './personSegmenter';

describe('fillModelInput', () => {
	it('writes red, green and blue as 0..1 and leaves the fourth byte out', () => {
		const input = new Float32Array(8);

		fillModelInput(new Uint8Array([ 255, 0, 51, 9, 0, 255, 102, 9 ]), input, 2, 2);

		expect(Array.from(input)).toEqual([ 0, 0, 1, 0, 0.2, 0, 1, 0.4 ].map((v) => Math.fround(v)));
	});
});

// A segmenter whose every call takes costMs on the test's clock.
const fake = (name: string, costMs: number, clock: { ms: number }) => {
	const state = { calls: 0, disposed: false, costMs, fail: false };
	const segmenter: PersonSegmenter = {
		name,
		width: 2,
		height: 1,
		async segment() {
			if (state.disposed) throw new Error(`${name} is used after it was freed`);
			if (state.fail) throw new Error(`${name} fails`);
			state.calls++;
			clock.ms += state.costMs;

			return new Float32Array(2);
		},
		dispose() { state.disposed = true; },
	};

	return { segmenter, state };
};

// The frames after which a model that is slow from the start is given up.
const WINDOW = SLOW_MODEL_WARMUP_FRAMES + (SLOW_MODEL_FRAMES * SLOW_MODEL_STRETCHES);
const frame = new Uint8Array(8);
// Lets promises that are already resolved run their handlers.
const settle = async () => { for (let i = 0; i < 5; i++) await Promise.resolve(); };

const setup = (preferredMs: number) => {
	const clock = { ms: 0 };
	const preferred = fake('new', preferredMs, clock);
	const fallback = fake('old', 1, clock);
	const asked = { times: 0 };
	const createFallback = async () => {
		asked.times++;

		return fallback.segmenter;
	};

	return { clock, preferred, fallback, asked, createFallback, now: () => clock.ms };
};

describe('createAdaptiveSegmenter, the preferred model from the start', () => {
	it('stays with the preferred model while it is fast enough', async () => {
		const { preferred, asked, createFallback, now } = setup(SLOW_MODEL_MS - 1);
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < WINDOW * 3; i++) await segmenter.segment(frame);

		expect(asked.times).toBe(0);
		expect(segmenter.name).toBe('new');
		expect(preferred.state.calls).toBe(WINDOW * 3);
	});

	it('changes to the fallback when the preferred model is too slow, and frees the preferred one', async () => {
		const { preferred, fallback, asked, createFallback, now } = setup(SLOW_MODEL_MS + 1);
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < WINDOW; i++) await segmenter.segment(frame);
		await settle();
		// The change waits for the next frame.
		expect(preferred.state.disposed).toBe(false);

		await segmenter.segment(frame);

		expect(asked.times).toBe(1);
		expect(segmenter.name).toBe('old');
		expect(preferred.state.disposed).toBe(true);
		expect(fallback.state.calls).toBe(1);
		expect(preferred.state.calls).toBe(WINDOW);

		// For good: the fallback is not measured and nothing else is asked for.
		for (let i = 0; i < WINDOW * 2; i++) await segmenter.segment(frame);
		expect(asked.times).toBe(1);
	});

	it('does not count the first frames, while the browser still compiles', async () => {
		const { preferred, asked, createFallback, now } = setup(SLOW_MODEL_MS * 10);
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < WINDOW; i++) {
			if (i === SLOW_MODEL_WARMUP_FRAMES) preferred.state.costMs = 1;
			await segmenter.segment(frame);
		}

		expect(asked.times).toBe(0);
	});

	it('does not change for a busy moment', async () => {
		const { preferred, asked, createFallback, now } = setup(1);
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < SLOW_MODEL_WARMUP_FRAMES; i++) await segmenter.segment(frame);
		// Slow and fast stretches in turn, never SLOW_MODEL_STRETCHES slow ones in a row.
		for (let stretch = 0; stretch < SLOW_MODEL_STRETCHES * 6; stretch++) {
			preferred.state.costMs = (stretch + 1) % SLOW_MODEL_STRETCHES ? SLOW_MODEL_MS * 3 : 1;
			for (let i = 0; i < SLOW_MODEL_FRAMES; i++) await segmenter.segment(frame);
		}
		await settle();
		await segmenter.segment(frame);

		expect(asked.times).toBe(0);
		expect(segmenter.name).toBe('new');
	});

	it('notices a machine that becomes slow later', async () => {
		const { preferred, createFallback, now } = setup(1);
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < WINDOW; i++) await segmenter.segment(frame);
		await settle();
		await segmenter.segment(frame);
		expect(segmenter.name).toBe('new');

		preferred.state.costMs = SLOW_MODEL_MS * 2;
		for (let i = 0; i < SLOW_MODEL_FRAMES * SLOW_MODEL_STRETCHES; i++) await segmenter.segment(frame);
		await settle();
		await segmenter.segment(frame);

		expect(segmenter.name).toBe('old');
	});

	it('stays with the preferred model when the fallback cannot be created', async () => {
		const { preferred, now } = setup(SLOW_MODEL_MS + 1);
		let asked = 0;
		const createFallback = async (): Promise<PersonSegmenter> => {
			asked++;

			throw new Error('no fallback');
		};
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < WINDOW * 2; i++) await segmenter.segment(frame);

		expect(asked).toBe(1);
		expect(segmenter.name).toBe('new');
		expect(preferred.state.disposed).toBe(false);
	});

	it('tells its owner when it gives the preferred model up, once', async () => {
		const { preferred, createFallback, now } = setup(SLOW_MODEL_MS + 1);
		let told = 0;
		const segmenter = createAdaptiveSegmenter({
			first: preferred.segmenter, firstIsPreferred: true, createFallback, now, onGiveUp: () => { told++; },
		});

		for (let i = 0; i < WINDOW - 1; i++) await segmenter.segment(frame);
		expect(told).toBe(0);
		for (let i = 0; i < WINDOW * 2; i++) await segmenter.segment(frame);

		expect(told).toBe(1);
	});

	it('changes to the fallback when the preferred model fails', async () => {
		const { preferred, fallback, asked, createFallback, now } = setup(1);
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		await segmenter.segment(frame);
		preferred.state.fail = true;
		await expect(segmenter.segment(frame)).rejects.toThrow('new fails');
		await settle();
		await segmenter.segment(frame);

		expect(asked.times).toBe(1);
		expect(segmenter.name).toBe('old');
		expect(fallback.state.calls).toBe(1);
	});

	it('does not free a model while a frame is with it', async () => {
		const { clock, fallback, now } = setup(1);
		let finishFrame: (() => void) | undefined;
		let deliverFallback: (() => void) | undefined;
		const createFallback = () => new Promise<PersonSegmenter>((resolve) => { deliverFallback = () => resolve(fallback.segmenter); });
		const state = { calls: 0, disposed: false, usedAfterDispose: false };
		const preferred: PersonSegmenter = {
			name: 'new',
			width: 2,
			height: 1,
			async segment() {
				state.calls++;
				clock.ms += SLOW_MODEL_MS + 1;
				// The frame after the window stays with the model until the test lets it go.
				if (state.calls === WINDOW + 1) await new Promise<void>((resolve) => { finishFrame = resolve; });
				if (state.disposed) state.usedAfterDispose = true;

				return new Float32Array(2);
			},
			dispose() { state.disposed = true; },
		};
		const segmenter = createAdaptiveSegmenter({ first: preferred, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < WINDOW; i++) await segmenter.segment(frame);
		// The fallback arrives while the next frame is still with the preferred model.
		const slowFrame = segmenter.segment(frame);

		await settle();
		deliverFallback?.();
		await settle();
		expect(state.disposed).toBe(false);

		finishFrame?.();
		await slowFrame;
		await segmenter.segment(frame);

		expect(state.usedAfterDispose).toBe(false);
		expect(state.disposed).toBe(true);
		expect(fallback.state.calls).toBe(1);
	});

	it('frees a fallback that arrives after the effect was switched off', async () => {
		const { preferred, fallback, now } = setup(SLOW_MODEL_MS + 1);
		let deliver: (() => void) | undefined;
		const createFallback = () => new Promise<PersonSegmenter>((resolve) => { deliver = () => resolve(fallback.segmenter); });
		const segmenter = createAdaptiveSegmenter({ first: preferred.segmenter, firstIsPreferred: true, createFallback, now });

		for (let i = 0; i < WINDOW; i++) await segmenter.segment(frame);
		segmenter.dispose();
		deliver?.();
		await settle();

		expect(preferred.state.disposed).toBe(true);
		expect(fallback.state.disposed).toBe(true);
	});
});

describe('createAdaptiveSegmenter, the preferred model arrives later', () => {
	it('starts with the fallback and changes when the preferred model arrives', async () => {
		const { preferred, fallback, asked, createFallback, now } = setup(1);
		let deliver: (() => void) | undefined;
		const later = new Promise<PersonSegmenter>((resolve) => { deliver = () => resolve(preferred.segmenter); });
		const segmenter = createAdaptiveSegmenter({ first: fallback.segmenter, firstIsPreferred: false, later, createFallback, now });

		for (let i = 0; i < WINDOW * 2; i++) await segmenter.segment(frame);
		// The fallback is not measured.
		expect(asked.times).toBe(0);
		expect(segmenter.name).toBe('old');

		deliver?.();
		await settle();
		await segmenter.segment(frame);

		expect(segmenter.name).toBe('new');
		expect(fallback.state.disposed).toBe(true);
		expect(preferred.state.calls).toBe(1);
	});

	it('measures the preferred model once it runs, and goes back when it is too slow', async () => {
		const clock = { ms: 0 };
		const preferred = fake('new', SLOW_MODEL_MS + 1, clock);
		const first = fake('old', 1, clock);
		const second = fake('old again', 1, clock);
		const segmenter = createAdaptiveSegmenter({
			first: first.segmenter,
			firstIsPreferred: false,
			later: Promise.resolve(preferred.segmenter),
			createFallback: async () => second.segmenter,
			now: () => clock.ms,
		});

		await settle();
		for (let i = 0; i < WINDOW; i++) await segmenter.segment(frame);
		expect(segmenter.name).toBe('new');
		await settle();
		await segmenter.segment(frame);

		expect(segmenter.name).toBe('old again');
		expect(preferred.state.disposed).toBe(true);
	});

	it('stays with the fallback when the preferred model cannot be loaded', async () => {
		const { fallback, createFallback, now } = setup(1);
		const segmenter = createAdaptiveSegmenter({
			first: fallback.segmenter,
			firstIsPreferred: false,
			later: Promise.reject(new Error('no download')),
			createFallback,
			now,
		});

		await settle();
		await segmenter.segment(frame);

		expect(segmenter.name).toBe('old');
		expect(fallback.state.disposed).toBe(false);
	});

	it('frees a preferred model that arrives after the effect was switched off', async () => {
		const { preferred, fallback, createFallback, now } = setup(1);
		let deliver: (() => void) | undefined;
		const later = new Promise<PersonSegmenter>((resolve) => { deliver = () => resolve(preferred.segmenter); });
		const segmenter = createAdaptiveSegmenter({ first: fallback.segmenter, firstIsPreferred: false, later, createFallback, now });

		await segmenter.segment(frame);
		segmenter.dispose();
		deliver?.();
		await settle();

		expect(preferred.state.disposed).toBe(true);
	});

	it('refuses a model with a mask of another size', async () => {
		const { fallback, createFallback, now } = setup(1);
		let disposed = false;
		const other: PersonSegmenter = { name: 'other', width: 4, height: 1, segment: async () => new Float32Array(4), dispose() { disposed = true; } };
		const segmenter = createAdaptiveSegmenter({ first: fallback.segmenter, firstIsPreferred: false, later: Promise.resolve(other), createFallback, now });

		await settle();
		await segmenter.segment(frame);

		expect(segmenter.name).toBe('old');
		expect(disposed).toBe(true);
	});
});
