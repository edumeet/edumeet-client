import { Default } from './types';

export type TenantEncryption = Pick<Default, 'tenantId'> & Partial<Pick<Default, 'endToEndEncryption' | 'endToEndEncryptionLock'>>;

export const tenantDefault = <T extends Pick<Default, 'tenantId'>>(defaults: T[], tenantId: unknown): T | undefined =>
	defaults.find((d) => String(d.tenantId) === String(tenantId));

export const roomEncrypted = (own: boolean | null | undefined, tenant: TenantEncryption | undefined): boolean =>
	Boolean(tenant?.endToEndEncryptionLock ? tenant.endToEndEncryption : own ?? tenant?.endToEndEncryption);
