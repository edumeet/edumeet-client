import EventEmitter from 'events';
import type { EffectTrack } from '../utils/effectbackground/EffectTrack';
import { createPersonSegmenter, PersonSegmenter, reasonForFallbackOnly, SegmenterStatus, withStatus } from '../utils/effectbackground/personSegmenter';
import { deviceInfo, isTouchDeviceWithLinuxUserAgent } from '../utils/deviceInfo';
import { Logger } from '../utils/Logger';
import { BackgroundConfig, PersonModelChoice } from '../utils/types';

const logger = new Logger('EffectsService');

// What the settings show about the person model: the model that answered last, and why it is the selfie segmenter
// when the newer one was not tried or was given up.
export interface PersonModelStatus extends SegmenterStatus {
	reason?: string;
}

let AppliedEffectTrack: typeof EffectTrack;

/**
 * A service that handles tensorflow and mediapipe effects on the video stream, and RNNoise on the audio stream.
 */
export class EffectsService extends EventEmitter {
	public effectTracks = new Map<string, EffectTrack>();
	public webGLSupport = false;
	// The newer person model was too slow or failed in this page: the selfie segmenter from here on.
	private preferredModelGivenUp = false;
	// The newer person model was not there in time and has not arrived yet: tracks do not wait for it again.
	private preferredModelLate = false;

	// Of the track that reported last, undefined while no effect runs. 'personModelStatus' is emitted when it changes.
	public personModelStatus: PersonModelStatus | undefined;

	public async applyEffect(
		track: MediaStreamTrack,
		backgroundConfig: BackgroundConfig,
		personModel: PersonModelChoice = 'auto',
	): Promise<MediaStreamTrack> {
		logger.debug('applyEffect() [track.id %s, kind: %s]', track.id, track.kind);
		if (track.kind !== 'video')
			throw new Error('Audio effects are not yet implemented.');

		const segmenter = await this.createSegmenter(track, personModel);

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
			if (this.effectTracks.size === 0) this.setPersonModelStatus(undefined);
		}
	}

	/**
	 * The model that finds the person. The newer one (PP-HumanSegV2-Lite in LiteRT.js) where it can be loaded and is
	 * fast enough, the selfie segmenter everywhere else: on phones and tablets, for an upright picture, without wasm
	 * SIMD, when the download fails, and on machines where the newer one turns out too slow.
	 *
	 * The newer one is a large download the first time (LiteRT.js, 11 MB). The effect does not wait for it: unless it
	 * is at hand (in the browser's cache, or loaded in this page), the effect starts with the selfie segmenter, the
	 * download starts after that, so that the two do not share the line, and the newer model takes over when it has
	 * arrived. See createPersonSegmenter.
	 *
	 * A machine that was too slow for the newer model, or on which it failed, is not asked again until the page is
	 * loaded again: every camera track (the preview, the one that is sent, a changed camera) would otherwise pay for
	 * the measuring with seconds of slow frames.
	 */
	private setPersonModelStatus(status: PersonModelStatus | undefined): void {
		this.personModelStatus = status;
		this.emit('personModelStatus', status);
	}

	private async createSegmenter(track: MediaStreamTrack, choice: PersonModelChoice): Promise<PersonSegmenter> {
		const createFallback = async () => {
			const { createTFLiteSegmenter } = await import('../utils/effectbackground/tfliteSegmenter');

			return createTFLiteSegmenter();
		};
		const { width, height } = track.getSettings();
		// Decided before anything of LiteRT.js is loaded.
		let reason = reasonForFallbackOnly({
			choice,
			givenUp: this.preferredModelGivenUp,
			platform: deviceInfo().platform,
			touchLinux: isTouchDeviceWithLinuxUserAgent(),
			width,
			height
		});
		let segmenter: PersonSegmenter | undefined;

		try {
			if (!reason) {
				const { createLiteRtSegmenter, hasWasmSimd, isLiteRtSegmenterAtHand } = await import('../utils/effectbackground/liteRtSegmenter');

				if (hasWasmSimd()) {
					segmenter = await createPersonSegmenter({
						isPreferredAtHand: isLiteRtSegmenterAtHand,
						createPreferred: createLiteRtSegmenter,
						createFallback,
						onGiveUp: () => {
							this.preferredModelGivenUp = true;
							reason = 'too slow or failing on this device';
						},
						keepWhenSlow: choice === 'pphumanseg',
						waitForPreferred: !this.preferredModelLate,
						onLate: (arrival) => {
							this.preferredModelLate = true;
							arrival.then(() => { this.preferredModelLate = false; }, () => {});
						},
					});
				} else {
					reason = 'no wasm SIMD';
				}
			}
		} catch (error) {
			logger.warn('createSegmenter() using the selfie segmenter [error: %o]', error);
			reason = 'the newer model could not be loaded';
		}

		if (reason) logger.debug('createSegmenter() %s: the selfie segmenter', reason);
		if (!segmenter) segmenter = await createFallback();

		logger.debug('createSegmenter() [segmenter: %s]', segmenter.name);

		// A reason is only ever set when the selfie segmenter runs or is about to take over.
		return withStatus(segmenter, (status) => this.setPersonModelStatus({ ...status, reason }));
	}
}
