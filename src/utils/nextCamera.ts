export const cameraFacing = (label: string): 'front' | 'back' | undefined => {
	if (/front|user|selfie/i.test(label)) return 'front';
	if (/back|rear|environment/i.test(label)) return 'back';
};

// Phones list several back lenses, so front and back alternate when the labels say which is which.
export const nextCamera = (cameras: MediaDeviceInfo[], selectedId?: string): MediaDeviceInfo | undefined => {
	if (cameras.length < 2) return undefined;

	const current = cameras.find((camera) => camera.deviceId === selectedId) ?? cameras[0];
	const facing = cameraFacing(current.label);
	const opposite = facing && cameras.find((camera) => {
		const other = cameraFacing(camera.label);

		return other && other !== facing;
	});

	return opposite || cameras[(cameras.indexOf(current) + 1) % cameras.length];
};
