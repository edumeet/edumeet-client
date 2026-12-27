import { describe, expect, it, vi } from 'vitest';

const createTFLiteSegmenter = vi.hoisted(() => vi.fn());
const createTrack = vi.hoisted(() => vi.fn());

vi.mock('../utils/effectbackground/personSegmenter', () => ({ createPersonSegmenter: vi.fn(), reasonForFallbackOnly: () => 'a phone' }));
vi.mock('../utils/effectbackground/tfliteSegmenter', () => ({ createTFLiteSegmenter }));
vi.mock('../utils/effectbackground/EffectTrack', () => ({ EffectTrack: { createTrack } }));
vi.mock('../utils/deviceInfo', () => ({ deviceInfo: () => ({ platform: 'mobile' }), isTouchDeviceWithLinuxUserAgent: () => false }));

import { EffectsService } from './effectsService';
import { BackgroundType } from '../utils/types';
import { VideoBackgroundError } from '../utils/videoBackgroundError';

const camera = { id: 'camera', kind: 'video', getSettings: () => ({ width: 640, height: 360 }) } as unknown as MediaStreamTrack;

describe('a video background that cannot be started', () => {
	it('is reported as such when the model does not load, with the reason', async () => {
		const reason = new Error('Could not create ML Backend');

		createTFLiteSegmenter.mockRejectedValueOnce(reason);

		const error = await new EffectsService().applyEffect(camera, { type: BackgroundType.BLUR })
			.catch((e: unknown) => e);

		expect(error).toBeInstanceOf(VideoBackgroundError);
		expect((error as Error).cause).toBe(reason);
	});

	it('is reported as such when the picture cannot be drawn, and lets go of the model', async () => {
		const dispose = vi.fn();

		createTFLiteSegmenter.mockResolvedValueOnce({ name: 'model', dispose });
		createTrack.mockImplementationOnce(() => { throw new Error('no canvas'); });

		await expect(new EffectsService().applyEffect(camera, { type: BackgroundType.BLUR })).rejects.toBeInstanceOf(VideoBackgroundError);
		expect(dispose).toHaveBeenCalledOnce();
	});
});
