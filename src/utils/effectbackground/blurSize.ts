// The background blur is tuned on the default camera picture, 640x360, and scales with the picture's short side, so it
// covers the same share of every picture and does not change when a phone is turned.
const REFERENCE_SHORT_SIDE = 360;

// The WebGL blur runs a fixed kernel on a copy of the picture whose short side has this many pixels (half of the
// reference, as before).
const WEBGL_WORKING_SHORT_SIDE = 180;

// The radius of the canvas blur at the reference size.
const CANVAS_REFERENCE_RADIUS = 8;

export const webglBlurWorkingSize = (width: number, height: number): { width: number, height: number } => {
	const scale = WEBGL_WORKING_SHORT_SIDE / Math.min(width, height);

	return {
		width: Math.max(1, Math.round(width * scale)),
		height: Math.max(1, Math.round(height * scale)),
	};
};

export const canvasBlurRadius = (width: number, height: number): number =>
	CANVAS_REFERENCE_RADIUS * Math.min(width, height) / REFERENCE_SHORT_SIDE;
