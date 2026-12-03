import { describe, expect, it } from 'vitest';
import { regionsForSave } from './tenantRegions';

describe('regionsForSave', () => {
	it('sends the chosen regions for a super admin', () => {
		expect(regionsForSave(true, true, [ 'eu-north', 'eu-west' ])).toEqual({ allowedMediaNodeRegions: [ 'eu-north', 'eu-west' ] });
	});

	it('sends an empty list for a super admin who does not limit the regions', () => {
		expect(regionsForSave(true, false, [ 'eu-north' ])).toEqual({ allowedMediaNodeRegions: [] });
	});

	it('leaves the regions out for everyone else, whatever the form shows', () => {
		expect(regionsForSave(false, true, [ 'eu-north' ])).toEqual({});
		expect(regionsForSave(false, false, [])).toEqual({});
	});
});
