import { MediaDevice } from '../services/deviceService';

export const cameraFacing = ({ facingMode, label }: Pick<MediaDevice, 'facingMode' | 'label'>): 'front' | 'back' | undefined => {
	if (facingMode === 'user') return 'front';
	if (facingMode === 'environment') return 'back';
	if (/front|user|selfie/i.test(label)) return 'front';
	if (/back|rear|environment/i.test(label)) return 'back';
};

// Phones list several back lenses, so front and back alternate when it is known which is which.
export const nextCamera = (cameras: MediaDeviceInfo[], selectedId?: string): MediaDeviceInfo | undefined => {
	if (cameras.length < 2) return undefined;

	const current = cameras.find((camera) => camera.deviceId === selectedId) ?? cameras[0];
	const facing = cameraFacing(current);
	const opposite = facing && cameras.find((camera) => {
		const other = cameraFacing(camera);

		return other && other !== facing;
	});

	return opposite || cameras[(cameras.indexOf(current) + 1) % cameras.length];
};
