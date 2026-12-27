import { createCanvasPipeline } from './CanvasPipeline';
import { BackgroundConfig, BackgroundEffectPipeline, BackgroundPipelineOptions } from '../types';
import { createWebGLPipeline } from './WebGLPipeline';
import type { PersonSegmenter } from './personSegmenter';
import { Logger } from '../Logger';

const logger = new Logger('EffectTrack');

type workerMessage = {
	timeout: boolean
}

export class EffectBackgroundNotSupportedError extends Error {
	constructor(message: string) {
		super(message);

		this.name = 'EffectBackgroundNotSupportedError';

		if (Error.hasOwnProperty('captureStackTrace')) // Only in V8.
			Error.captureStackTrace(this, EffectBackgroundNotSupportedError);
		else
			this.stack = (new Error(message)).stack;
	}
}

export class EffectTrack {
	#segmenter: PersonSegmenter;
	#stream?: MediaStream;
	#worker: Worker;
	#stopped = false;
	// The frame being worked on, if any.
	#rendering?: Promise<void>;
	#pipeline?: BackgroundEffectPipeline;
	#pipelineOptions?: BackgroundPipelineOptions;
	#targetFps = 30;
	#timeoutId = 1;
	#useWebGL: boolean;
	public outputTrack: MediaStreamTrack;
	public inputTrack: MediaStreamTrack;

	// HTML elements
	#inputVideo = document.createElement('video');
	#outputCanvas = document.createElement('canvas');

	private constructor(
		segmenter: PersonSegmenter,
		inputTrack: MediaStreamTrack,
		useWebGL: boolean,
		backgroundConfig: BackgroundConfig,
	) {
		logger.debug('constructor() [inputTrack.id %s, useWebGL: %s', inputTrack.id, useWebGL);
		this.#segmenter = segmenter;
		this.#worker = this.#createWebWorker(backgroundConfig.type);
		this.#useWebGL = useWebGL;
		this.inputTrack = inputTrack;
		this.outputTrack = this.#startEffect(inputTrack, backgroundConfig);
	}

	// The track owns the segmenter from here on and disposes of it when it stops.
	public static createTrack(segmenter: PersonSegmenter, inputTrack: MediaStreamTrack, useWebGL: boolean, backgroundConfig: BackgroundConfig): EffectTrack {
		return new EffectTrack(segmenter, inputTrack, useWebGL, backgroundConfig);
	}

	public async stop() {
		logger.debug('stop()');

		if (this.#stopped) return;
		this.#stopped = true;

		try {
			this.inputTrack.stop();
			this.outputTrack.stop();
			this.#stream = undefined;
			this.#inputVideo.srcObject = null;
			this.#worker.postMessage({ timeoutId: this.#timeoutId });
			this.#worker.terminate();
			// A frame that is still with the model finishes first: it uses what is freed below.
			await this.#rendering;
			this.#pipeline?.cleanup();
			this.#segmenter.dispose();
		} catch (e) {
			logger.error(e);
		}
	}

	#startEffect(inputTrack: MediaStreamTrack, backgroundConfig: BackgroundConfig) {
		this.#inputVideo = document.createElement('video');

		const { width, height } = inputTrack.getSettings();

		if (!width || !height) throw new Error('Missing track width and/or height');

		const effectTrack = this.#createEffectTrack(inputTrack);
		// Loaded once and kept for every rebuild: the background dialog revokes the image's address when it opens.
		let backgroundImage: HTMLImageElement | undefined;

		if (backgroundConfig.url) {
			backgroundImage = new Image();
			backgroundImage.src = backgroundConfig.url;
		}

		const pipelineOptions = {
			source: {
				element: this.#inputVideo,
				dimensions: { width, height }
			},
			canvas: this.#outputCanvas,
			segmenter: this.#segmenter,
			backgroundConfig,
			backgroundImage,
		};

		this.#pipelineOptions = pipelineOptions;
		this.#createRenderingPipeline(pipelineOptions);

		this.#inputVideo.onloadeddata = () => {
			this.#render();
			this.#inputVideo.onloadeddata = null;
		};

		return effectTrack;
	}

	#createRenderingPipeline(pipelineOptions: BackgroundPipelineOptions) {
		if (this.#useWebGL) {
			try {
				this.#pipeline = createWebGLPipeline(pipelineOptions);
			} catch (error) {
				logger.error('createWebGLPipeline() %o', error);
			}
		}
		if (!this.#pipeline) {
			try {
				this.#pipeline = createCanvasPipeline(pipelineOptions);
			} catch (error) {
				logger.error('createCanvasPipeline() %o', error);
			}
		}

		if (!this.#pipeline) throw new Error('No rendering pipeline');
	}

	#createWebWorker(effectType: BackgroundConfig['type']): Worker {
		logger.debug('#createWebWorker()');

		const script = `onmessage = function(event) {
			const timeoutIds = new Map();

			if (event.data.timeoutMs !== undefined) {
				const timeoutId = setTimeout(() => {
					postMessage({ timeout: true });
					timeoutIds.delete(event.data.timeoutId)
				}, event.data.timeoutMs);
				timeoutIds.set(event.data.timeoutId, timeoutId)
			} else {
				const id = timeoutIds.get(event.data.timeoutId)
				clearTimeout(id)
				timeoutIds.clear()
			}
		};`;

		const worker = new Worker(
			URL.createObjectURL(new Blob([ script ], { type: 'application/javascript' })),
			{ name: `${effectType}BackgroundService` }
		);

		worker.onmessage = (message: MessageEvent<workerMessage>) => {
			if (message.data.timeout) this.#render();
		};

		return worker;
	}

	#createEffectTrack(track: MediaStreamTrack) {
		logger.debug('#createTrack(), [track.id: %s]', track.id);

		const targetFps = track.getSettings().frameRate;

		if (!targetFps) throw new Error('No fps');

		logger.debug('targetFps: %s', targetFps);

		this.#targetFps = targetFps;

		if (!track) throw new Error('No video track');

		const {
			height,
			frameRate,
			width,
		} = track.getSettings ? track.getSettings() : track.getConstraints();

		this.#outputCanvas.width = width as number;
		this.#outputCanvas.height = height as number;
		this.#inputVideo.width = width as number;
		this.#inputVideo.height = height as number;
		this.#inputVideo.autoplay = true;
		this.#stream = new MediaStream();

		this.#stream.addTrack(track);
		this.#inputVideo.srcObject = this.#stream;

		return this.#outputCanvas.captureStream(frameRate as number).getVideoTracks()[0];
	}

	// A phone or tablet turned on its side delivers frames of another size; the effect was built for the size the camera
	// had when it started and would squeeze the turned picture into it.
	#followInputSize() {
		const { videoWidth: width, videoHeight: height } = this.#inputVideo;
		const options = this.#pipelineOptions;

		if (!options || !width || !height) return;
		if (width === options.source.dimensions.width && height === options.source.dimensions.height) return;

		logger.debug('#followInputSize() [from: %o, to: %dx%d]', options.source.dimensions, width, height);

		this.#outputCanvas.width = width;
		this.#outputCanvas.height = height;
		this.#inputVideo.width = width;
		this.#inputVideo.height = height;
		this.#pipeline?.cleanup();
		this.#pipeline = undefined;
		this.#pipelineOptions = { ...options, source: { ...options.source, dimensions: { width, height } } };
		this.#createRenderingPipeline(this.#pipelineOptions);
	}

	// One frame after the other: the next one is asked for when this one is done, so that two frames never work on the
	// pipeline's buffers at the same time. A frame that takes longer than the camera's interval lowers the frame rate.
	#render() {
		if (this.#stopped) return;

		const startTime = performance.now();

		try {
			this.#followInputSize();
			if (!this.#pipeline) throw new Error('No pipeline');

			this.#rendering = Promise.resolve(this.#pipeline.render())
				.catch((error) => logger.error('#render() %o', error))
				.then(() => {
					this.#rendering = undefined;
					if (this.#stopped) return;

					this.#worker.postMessage({
						timeoutId: this.#timeoutId,
						timeoutMs: Math.max(0, (1000 / this.#targetFps) - (performance.now() - startTime))
					});
					this.#timeoutId++;
				});
		} catch (error) {
			logger.error('#render() %o', error);
			this.stop();
		}
	}
}
