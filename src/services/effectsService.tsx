import EventEmitter from 'events';
import type { EffectTrack } from '../utils/effectbackground/EffectTrack';
import { createAdaptiveSegmenter, PersonSegmenter } from '../utils/effectbackground/personSegmenter';
import { Logger } from '../utils/Logger';
import { BackgroundConfig } from '../utils/types';

const logger = new Logger('EffectsService');

let AppliedEffectTrack: typeof EffectTrack;

/**
 * A service that handles tensorflow and mediapipe effects on the video stream, and RNNoise on the audio stream.
 */
export class EffectsService extends EventEmitter {
	public effectTracks = new Map<string, EffectTrack>();
	public webGLSupport = false;
	// The newer person model was too slow or failed in this page: the selfie segmenter from here on.
	private preferredModelGivenUp = false;

	public async applyEffect(
		track: MediaStreamTrack,
		backgroundConfig: BackgroundConfig,
	): Promise<MediaStreamTrack> {
		logger.debug('applyEffect() [track.id %s, kind: %s]', track.id, track.kind);
		if (track.kind !== 'video')
			throw new Error('Audio effects are not yet implemented.');

		const segmenter = await this.createSegmenter();

		let effectTrack: EffectTrack;

		try {
			if (!AppliedEffectTrack) ({ EffectTrack: AppliedEffectTrack } = await import('../utils/effectbackground/EffectTrack'));
			effectTrack = AppliedEffectTrack.createTrack(segmenter, track, this.webGLSupport, backgroundConfig);
		} catch (error) {
			segmenter.dispose();

			throw error;
		}

		this.effectTracks.set(effectTrack.outputTrack.id, effectTrack);

		return effectTrack.outputTrack;
	}

	public stop(trackId?: string): void {
		if (!trackId) return;

		logger.debug('stop() [trackId %s]', trackId);
	
		const track = this.effectTracks.get(trackId);

		if (track) {
			track.stop();
			this.effectTracks.delete(trackId);
		}
	}

	/**
	 * The model that finds the person. The newer one (PP-HumanSegV2-Lite in LiteRT.js) where it can be loaded and is
	 * fast enough, the selfie segmenter everywhere else: without wasm SIMD, when the download fails, and on machines
	 * where the newer one turns out too slow.
	 *
	 * The newer one is a large download the first time (LiteRT.js, 11 MB). The effect does not wait for it: unless it
	 * is at hand (in the browser's cache, or loaded in this page), the effect starts with the selfie segmenter, the
	 * download starts after that, so that the two do not share the line, and the newer model takes over when it has
	 * arrived.
	 *
	 * A machine that was too slow for the newer model, or on which it failed, is not asked again until the page is
	 * loaded again: every camera track (the preview, the one that is sent, a changed camera) would otherwise pay for
	 * the measuring with seconds of slow frames.
	 */
	private async createSegmenter(): Promise<PersonSegmenter> {
		const createFallback = async () => {
			const { createTFLiteSegmenter } = await import('../utils/effectbackground/tfliteSegmenter');

			return createTFLiteSegmenter();
		};
		let segmenter: PersonSegmenter | undefined;

		try {
			const { createLiteRtSegmenter, hasWasmSimd, isLiteRtSegmenterAtHand } = await import('../utils/effectbackground/liteRtSegmenter');

			const onGiveUp = () => { this.preferredModelGivenUp = true; };

			if (this.preferredModelGivenUp) {
				logger.debug('createSegmenter() the newer model was given up in this page');
			} else if (!hasWasmSimd()) {
				logger.debug('createSegmenter() no wasm SIMD');
			} else if (await isLiteRtSegmenterAtHand()) {
				segmenter = createAdaptiveSegmenter({ first: await createLiteRtSegmenter(), firstIsPreferred: true, createFallback, onGiveUp });
			} else {
				const first = await createFallback();

				segmenter = createAdaptiveSegmenter({ first, firstIsPreferred: false, later: createLiteRtSegmenter(), createFallback, onGiveUp });
			}
		} catch (error) {
			logger.warn('createSegmenter() no LiteRT.js segmenter, using the selfie segmenter [error: %o]', error);
		}

		if (!segmenter) segmenter = await createFallback();

		logger.debug('createSegmenter() [segmenter: %s]', segmenter.name);

		return segmenter;
	}
}
