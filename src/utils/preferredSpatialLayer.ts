export const preferredSpatialLayer = (width: number, pixelRatio: number): number => {
	const screenWidth = width * Math.min(Math.max(pixelRatio || 1, 1), 2);

	return screenWidth >= 480 ? screenWidth >= 960 ? 2 : 1 : 0;
};
