import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../utils/edumeetConfig', () => ({ default: { theme: {} } }));
vi.mock('../store', () => ({}));
vi.mock('./managementActions', () => ({ getTenantFromFqdn: () => 'getTenantFromFqdn', getUserData: () => 'getUserData' }));
vi.mock('../../components/translated/translatedComponents', () => ({
	invalidLoginLabel: () => 'invalid login',
	loginTabBlockedLabel: () => 'login tab blocked',
	noTenantFoundLabel: () => 'no tenant',
	sessionEndedLabel: () => 'session ended'
}));

import { logout, logoutInThisTab, signInWithToken, signOutHere } from './permissionsActions';

const management = (authenticate: () => Promise<unknown>) => ({
	authenticate: vi.fn(authenticate),
	authentication: { removeAccessToken: vi.fn(async () => undefined) }
});

const run = (thunk: unknown, managementService: unknown) => {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const dispatch: any = vi.fn((action: unknown) => (action === 'getUserData' ? Promise.resolve({ user: { name: 'Anna Nowak' } }) : action));

	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	return { dispatch, done: (thunk as any)(dispatch, () => ({}), { managementService: Promise.resolve(managementService) }) };
};

describe('signInWithToken', () => {
	it('has the token checked by the management service, then signs in as the sign-in tab does', async () => {
		const service = management(async () => ({ accessToken: 'jwt' }));
		const { dispatch, done } = run(signInWithToken('jwt'), service);

		expect(await done).toBe(true);
		expect(service.authenticate).toHaveBeenCalledWith({ accessToken: 'jwt', strategy: 'jwt' });
		expect(dispatch.mock.calls.some(([ action ]: [ unknown ]) => typeof action === 'function')).toBe(true);
		expect(dispatch).toHaveBeenCalledWith({ type: 'management/setUsername', payload: 'Anna Nowak' });
	});

	it('signs nobody in with a token the management service refuses', async () => {
		const service = management(async () => {
			throw Object.assign(new Error('jwt expired'), { code: 401 });
		});
		const { dispatch, done } = run(signInWithToken('old'), service);

		expect(await done).toBe(false);
		expect(service.authentication.removeAccessToken).toHaveBeenCalled();
		expect(dispatch).not.toHaveBeenCalled();
	});
});

describe('signOutHere', () => {
	it('forgets the token on this page and signs out, without a sign-out page', async () => {
		const open = vi.fn();

		vi.stubGlobal('window', { open });

		const service = management(async () => undefined);
		const { dispatch, done } = run(signOutHere(), service);

		await done;

		expect(service.authentication.removeAccessToken).toHaveBeenCalled();
		expect(dispatch.mock.calls.some(([ action ]: [ unknown ]) => typeof action === 'function')).toBe(true);
		expect(open).not.toHaveBeenCalled();
		vi.unstubAllGlobals();
	});
});

describe('logout and logoutInThisTab', () => {
	const signOut = (thunk: unknown, idToken: string | null) => {
		const storage = new Map<string, string>(idToken ? [ [ 'oidcIdToken', idToken ] ] : []);
		const win = { location: { hostname: 'meet.example.eu', replace: vi.fn() }, open: vi.fn() };

		vi.stubGlobal('localStorage', {
			getItem: (k: string) => storage.get(k) ?? null,
			removeItem: (k: string) => storage.delete(k)
		});
		vi.stubGlobal('window', win);

		const service = management(async () => undefined);
		const state = { signaling: { auth: {}, state: 'closed' } };
		const extra = {
			managementService: Promise.resolve(service),
			config: { managementUrl: 'https://admin.example.eu' },
			signalingService: { sendRequest: vi.fn() }
		};
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const dispatch: any = vi.fn((action: unknown) => {
			if (typeof action === 'function') return action(dispatch, () => state, extra);

			return action === 'getTenantFromFqdn' ? Promise.resolve(7) : action;
		});
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const done = (thunk as any)(dispatch, () => state, extra);

		return { done, service, storage, win };
	};
	const endSession = 'https://admin.example.eu/auth/logout?tenantId=7&id_token_hint=id-token';

	afterEach(() => vi.unstubAllGlobals());

	it('logout ends the session at the identity provider in a tab of its own, as before', async () => {
		const { done, service, storage, win } = signOut(logout(), 'id-token');

		await done;

		expect(service.authentication.removeAccessToken).toHaveBeenCalled();
		expect(storage.has('oidcIdToken')).toBe(false);
		expect(win.open).toHaveBeenCalledWith(endSession, 'logoutWindow');
		expect(win.location.replace).not.toHaveBeenCalled();
	});

	it('logoutInThisTab ends the session at the identity provider in this tab', async () => {
		const { done, service, storage, win } = signOut(logoutInThisTab(), 'id-token');

		expect(await done).toBe(true);
		expect(service.authentication.removeAccessToken).toHaveBeenCalled();
		expect(storage.has('oidcIdToken')).toBe(false);
		expect(win.location.replace).toHaveBeenCalledWith(endSession);
		expect(win.open).not.toHaveBeenCalled();
	});

	it('logoutInThisTab signs out here and stays when there is no session at the identity provider', async () => {
		const { done, service, win } = signOut(logoutInThisTab(), null);

		expect(await done).toBe(false);
		expect(service.authentication.removeAccessToken).toHaveBeenCalled();
		expect(win.location.replace).not.toHaveBeenCalled();
		expect(win.open).not.toHaveBeenCalled();
	});
});
