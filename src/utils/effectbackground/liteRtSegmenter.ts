/**
 * Runtime: LiteRT.js (@litertjs/core)
 * Copyright 2025 Google LLC
 * License: Apache 2.0
 * https://github.com/google-ai-edge/LiteRT
 *
 * Model: PP-HumanSegV2-Lite, portrait, 256x144 (PaddleSeg), converted to TFLite
 * Copyright (c) PaddlePaddle Authors
 * License: Apache 2.0
 * https://github.com/PaddlePaddle/PaddleSeg/tree/release/2.10/contrib/PP-HumanSeg
 * See public/model/README.md for where the file comes from and how it was converted.
 */

import type { LiteRtCompiledModel } from './liteRtModule';
import { Logger } from '../Logger';
import { fillModelInput, PersonSegmenter } from './personSegmenter';

const logger = new Logger('liteRtSegmenter');

const MODEL_PATH = '/model/pp_humanseg_v2_lite_portrait_256x144.tflite';
// The build copies the runtime's wasm files there from node_modules (vite.config.mts).
const RUNTIME_PATH = '/litert/';
const RUNTIME_WASM_FILES = [ 'litert_wasm_internal.wasm', 'litert_wasm_compat_internal.wasm' ];
const WIDTH = 256;
const HEIGHT = 144;

type LiteRtModule = typeof import('./liteRtModule');

// A module with one SIMD instruction (the test of the wasm-feature-detect library). Both variants of the runtime need
// wasm SIMD: without it the answer is known before 11 MB are downloaded.
const SIMD_TEST = new Uint8Array([
	0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11
]);

export const hasWasmSimd = (): boolean => {
	try {
		return WebAssembly.validate(SIMD_TEST);
	} catch {
		return false;
	}
};

let runtime: Promise<LiteRtModule> | undefined;
let runtimeLoaded = false;
let model: Promise<Uint8Array> | undefined;

// What a server compares a copy in a cache against.
const validatorOf = (response: Response): string =>
	response.headers.get('etag')?.replace(/^W\//, '') || response.headers.get('last-modified') || '';

// The validator of the file's copy in the browser's cache; undefined when there is no copy. Answered from the cache
// or not at all: nothing is downloaded for the question.
const cachedCopy = async (path: string): Promise<string | undefined> => {
	try {
		const response = await fetch(path, { cache: 'only-if-cached', mode: 'same-origin' });

		response.body?.cancel().catch(() => {});

		return response.ok ? validatorOf(response) : undefined;
	} catch {
		return undefined;
	}
};

// Whether the server still has the file the copy was made from: only the headers are asked for.
const isCurrent = async (path: string, validator: string): Promise<boolean> => {
	if (!validator) return false;

	try {
		const response = await fetch(path, { method: 'HEAD', cache: 'no-store' });

		return response.ok && validatorOf(response) === validator;
	} catch {
		return false;
	}
};

/**
 * Whether the segmenter can start without the large download: the runtime is loaded in this page, or the model file
 * and the runtime's wasm file are in the browser's cache and the server still has the same files.
 *
 * - Both files are asked for: a private window keeps the small model file but not the 11 MB of the runtime.
 * - The server is asked too: a copy in the cache is of no use when the file has changed, and many web servers call a
 *   file changed after every installation (nginx makes its ETag from the file's time and size).
 *
 * A "no" from the cache shows as a failed request in the browser's console. A wrong "no" (a browser that does not
 * answer the question, a server without ETag and Last-Modified) costs nothing but a start with the selfie segmenter.
 */
export const isLiteRtSegmenterAtHand = async (): Promise<boolean> => {
	if (runtimeLoaded) return true;

	const modelCopy = await cachedCopy(MODEL_PATH);

	if (modelCopy === undefined) return false;

	// The runtime comes in two variants, the browser gets one of them.
	for (const file of RUNTIME_WASM_FILES) {
		const wasmCopy = await cachedCopy(RUNTIME_PATH + file);

		if (wasmCopy !== undefined) {
			const current = await Promise.all([ isCurrent(MODEL_PATH, modelCopy), isCurrent(RUNTIME_PATH + file, wasmCopy) ]);

			return current.every(Boolean);
		}
	}

	return false;
};

// One runtime for the page, loaded when the effect is first switched on. A failure sticks until the page is loaded
// again: LiteRT.js refuses to be loaded a second time.
const loadRuntime = (): Promise<LiteRtModule> => {
	if (!runtime) {
		runtime = (async () => {
			const liteRt = await import('./liteRtModule');

			// The runtime writes its start-up notes ("INFO: ...") to the console as errors. The loader hands a global
			// Module object to the wasm module it creates, which is where Emscripten takes its output functions from:
			// send the notes to the debug log. The loader removes the object when it is done; after a failure we do.
			const note = (text: string) => logger.debug(text);
			const global = window as unknown as { Module?: unknown };
			const output = { print: note, printErr: note };

			global.Module = output;

			try {
				await liteRt.loadLiteRt(new URL(RUNTIME_PATH, window.location.origin).href);
			} finally {
				if (global.Module === output) delete global.Module;
			}
			runtimeLoaded = true;

			return liteRt;
		})();
	}

	return runtime;
};

const loadModel = (): Promise<Uint8Array> => {
	if (!model) {
		model = fetch(MODEL_PATH).then(async (response) => {
			if (!response.ok) throw new Error('Could not load model');

			return new Uint8Array(await response.arrayBuffer());
		});
		model.catch(() => { model = undefined; });
	}

	return model;
};

/**
 * The newer person model: PP-HumanSegV2-Lite in Google's LiteRT.js runtime, on the CPU with one thread. It leaves out
 * the things next to the head that the selfie segmenter marks, and its mask is steadier. It costs about three times
 * the computing time and needs wasm SIMD. Throws when the runtime or the model cannot be loaded; the caller then
 * uses the selfie segmenter.
 */
export const createLiteRtSegmenter = async (): Promise<PersonSegmenter> => {
	if (!hasWasmSimd()) throw new Error('No wasm SIMD');

	// The first use downloads the runtime (11 MB, 3 MB compressed) and the model (2 MB). The caller does not hold the
	// effect back for that, see isLiteRtSegmenterAtHand.
	const [ liteRt, modelData ] = await Promise.all([ loadRuntime(), loadModel() ]);
	// One compiled model per segmenter: two camera tracks (the preview and the one being sent) do not share state.
	let compiled: LiteRtCompiledModel | undefined = await liteRt.loadAndCompile(modelData, {
		accelerator: 'wasm',
		cpuOptions: { numThreads: 1 },
	});
	const pixelCount = WIDTH * HEIGHT;
	const input = new Float32Array(pixelCount * 3);
	const mask = new Float32Array(pixelCount);

	return {
		name: 'PP-HumanSegV2-Lite (LiteRT.js)',
		width: WIDTH,
		height: HEIGHT,
		async segment(rgba) {
			if (!compiled) throw new Error('Segmenter is disposed');

			fillModelInput(rgba, input, 0, pixelCount);

			// LiteRT.js tensors live in wasm memory and are freed by hand.
			const inputTensor = new liteRt.Tensor(input, [ 1, HEIGHT, WIDTH, 3 ]);

			try {
				const [ output ] = await compiled.run(inputTensor);

				try {
					mask.set(output.toTypedArray() as Float32Array);
				} finally {
					output.delete();
				}
			} finally {
				inputTensor.delete();
			}

			return mask;
		},
		dispose() {
			compiled?.delete();
			compiled = undefined;
		},
	};
};
