/**
 * ML Backend: TF Lite
 * Copyright 2018 Google LLC
 * License: Apache 2.0
 * https://github.com/google-coral/tflite/blob/master/LICENSE
 *
 * Model: MediaPipe Selfie Segmentation
 * Copyright 2021 Google LLC
 * License: Apache 2.0
 * https://storage.googleapis.com/mediapipe-assets/Model%20Card%20MediaPipe%20Selfie%20Segmentation.pdf
 */

import { Logger } from '../Logger';
import { timeoutPromise } from '../timeoutPromise';
import { fillModelInput, PersonSegmenter } from './personSegmenter';

const logger = new Logger('tfliteSegmenter');

// Both come from /tflite/tflite.js and /tflite/tflite-simd.js, which index.html loads.
declare function createTFLiteModule(): Promise<TFLite>
declare function createTFLiteSIMDModule(): Promise<TFLite>

export interface TFLite {
	_getModelBufferMemoryOffset(): number
	_getInputMemoryOffset(): number
	_getInputHeight(): number
	_getInputWidth(): number
	_getInputChannelCount(): number
	_getOutputMemoryOffset(): number
	_getOutputHeight(): number
	_getOutputWidth(): number
	_getOutputChannelCount(): number
	// eslint-disable-next-line no-unused-vars
	_loadModel(bufferSize: number): number
	_runInference(): number
	/* eslint-disable @typescript-eslint/no-explicit-any */
	HEAPU8: any
	HEAPF32: any
	/* eslint-enable @typescript-eslint/no-explicit-any */
}

const MODEL_PATH = '/model/selfie_segmenter_landscape.tflite';
const LOAD_BACKEND_TIMEOUT = 10000;

let model: Promise<ArrayBuffer> | undefined;

const loadModel = (): Promise<ArrayBuffer> => {
	if (!model) {
		model = fetch(MODEL_PATH).then((response) => {
			if (!response.ok) throw new Error('Could not load model');

			return response.arrayBuffer();
		});
		// A failed download must not stick: the next time the effect is switched on tries again.
		model.catch(() => { model = undefined; });
	}

	return model;
};

const createBackend = async (): Promise<TFLite> => {
	let backend: TFLite | undefined;

	// Try if browser has SIMD-support.
	try {
		backend = await timeoutPromise(createTFLiteSIMDModule(), LOAD_BACKEND_TIMEOUT);
		if (!backend) throw new Error('No ML Backend');
	} catch (error) {
		logger.error(error);
	}

	// If not, try without SIMD support.
	if (!backend) {
		try {
			backend = await timeoutPromise(createTFLiteModule(), LOAD_BACKEND_TIMEOUT);
			if (!backend) throw new Error('No ML Backend');
		} catch (error) {
			logger.error(error);
		}
	}

	if (!backend) throw new Error('Could not create ML Backend');

	return backend;
};

/**
 * The person model eduMEET has used since 2023: MediaPipe's selfie segmenter in the client's own TensorFlow Lite build.
 * Small and fast, and it runs in every browser with WebAssembly. Its weakness is things next to the head (a chair, a
 * cloth, a sheet of paper) that it takes for part of the person.
 */
export const createTFLiteSegmenter = async (): Promise<PersonSegmenter> => {
	const [ backend, modelData ] = await Promise.all([ createBackend(), loadModel() ]);

	backend.HEAPU8.set(new Uint8Array(modelData), backend._getModelBufferMemoryOffset());
	if (backend._loadModel(modelData.byteLength) !== 0) throw new Error('Could not load model into ML Backend');

	const width = backend._getInputWidth();
	const height = backend._getInputHeight();
	const pixelCount = width * height;
	const inputOffset = backend._getInputMemoryOffset() / 4;
	const outputOffset = backend._getOutputMemoryOffset() / 4;

	return {
		name: 'selfie segmenter (TFLite)',
		width,
		height,
		async segment(rgba) {
			// HEAPF32 is read anew every time: the wasm memory can move when it grows.
			fillModelInput(rgba, backend.HEAPF32, inputOffset, pixelCount);
			backend._runInference();

			return backend.HEAPF32.subarray(outputOffset, outputOffset + pixelCount);
		},
		dispose() {
			// Nothing to free by hand: the backend goes with its last reference.
		},
	};
};
