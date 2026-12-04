// The media node regions of a tenant are the operator's: only a super admin sets them, and
// the management server refuses a change by anyone else. A save by anyone else leaves them
// out, so it keeps them as they are.
export const regionsForSave = (
	canEditRegions: boolean,
	limitRegions: boolean,
	regions: string[]
): { allowedMediaNodeRegions?: string[] } =>
	(canEditRegions ? { allowedMediaNodeRegions: limitRegions ? regions : [] } : {});
