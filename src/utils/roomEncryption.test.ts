import { describe, expect, it } from 'vitest';
import { roomEncrypted, tenantDefault, TenantEncryption } from './roomEncryption';

const tenant = (endToEndEncryption: unknown, endToEndEncryptionLock: unknown = false) =>
	({ tenantId: '1', endToEndEncryption, endToEndEncryptionLock }) as TenantEncryption;

describe('roomEncrypted', () => {
	it.each([ null, undefined ])('follows the tenant default when the room has no setting: %s', (own) => {
		expect(roomEncrypted(own, tenant(true))).toBe(true);
		expect(roomEncrypted(own, tenant(false))).toBe(false);
		expect(roomEncrypted(own, tenant(null))).toBe(false);
		expect(roomEncrypted(own, undefined)).toBe(false);
	});

	it('takes the setting of the room before the tenant default', () => {
		expect(roomEncrypted(false, tenant(true))).toBe(false);
		expect(roomEncrypted(true, tenant(false))).toBe(true);
		expect(roomEncrypted(true, undefined)).toBe(true);
	});

	it('takes the locked tenant default before the setting of the room', () => {
		expect(roomEncrypted(false, tenant(true, true))).toBe(true);
		expect(roomEncrypted(true, tenant(false, true))).toBe(false);
		expect(roomEncrypted(true, tenant(null, true))).toBe(false);
	});

	it('takes the 0 and 1 of MySQL', () => {
		expect(roomEncrypted(0 as unknown as boolean, tenant(1, 0))).toBe(false);
		expect(roomEncrypted(null, tenant(1, 0))).toBe(true);
		expect(roomEncrypted(0 as unknown as boolean, tenant(1, 1))).toBe(true);
	});
});

describe('tenantDefault', () => {
	it('finds the tenant by a number or a string', () => {
		const defaults = [ { ...tenant(false), tenantId: '2' }, tenant(true) ];

		expect(tenantDefault(defaults, 1)).toBe(defaults[1]);
		expect(tenantDefault(defaults, '1')).toBe(defaults[1]);
		expect(tenantDefault(defaults, 3)).toBeUndefined();
	});
});
