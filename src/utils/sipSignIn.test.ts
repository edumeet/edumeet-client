import { describe, expect, it, vi } from 'vitest';
import { gatewayAddress, gatewayIdFrom, handOverSignIn, insideFrame, openedFromGateway, readRoomSystemCall, remoteAddress } from './sipSignIn';

describe('gatewayAddress', () => {
	it('takes an https address without the trailing slash', () => {
		expect(gatewayAddress('https://sip.example.org/')).toBe('https://sip.example.org');
		expect(gatewayAddress(' https://sip.example.org ')).toBe('https://sip.example.org');
	});

	it('takes nothing else', () => {
		expect(gatewayAddress(undefined)).toBeUndefined();
		expect(gatewayAddress('')).toBeUndefined();
		expect(gatewayAddress('http://sip.example.org')).toBeUndefined();
		expect(gatewayAddress('javascript:alert(1)')).toBeUndefined();
	});
});

describe('gatewayIdFrom', () => {
	it('takes a gateway id from the link', () => {
		expect(gatewayIdFrom('?gw=fcfxlzh08o1sdyj6b5u58cr2')).toBe('fcfxlzh08o1sdyj6b5u58cr2');
	});

	it('refuses anything that is not a gateway id', () => {
		expect(gatewayIdFrom('')).toBeUndefined();
		expect(gatewayIdFrom('?gw=')).toBeUndefined();
		expect(gatewayIdFrom('?gw=a/../b')).toBeUndefined();
		expect(gatewayIdFrom(`?gw=${'a'.repeat(65)}`)).toBeUndefined();
	});
});

describe('remoteAddress', () => {
	it('is the remote control page of the call', () => {
		expect(remoteAddress('https://sip.example.org', 'abc123')).toBe('https://sip.example.org/interact?gwId=abc123');
	});
});

describe('openedFromGateway', () => {
	it('is true when the remote control page of the SIP gateway opened the page', () => {
		expect(openedFromGateway('https://sip.example.org', 'https://sip.example.org/')).toBe(true);
		expect(openedFromGateway('https://sip.example.org', 'https://sip.example.org/interact?gwId=abc')).toBe(true);
	});

	it('is false for another site, no referrer, or no SIP gateway', () => {
		expect(openedFromGateway('https://sip.example.org', 'https://evil.example.com/')).toBe(false);
		expect(openedFromGateway('https://sip.example.org', 'https://sip.example.org.evil.example.com/')).toBe(false);
		expect(openedFromGateway('https://sip.example.org', '')).toBe(false);
		expect(openedFromGateway(undefined, 'https://sip.example.org/')).toBe(false);
		expect(openedFromGateway('https://sip.example.org', 'not a url')).toBe(false);
	});
});

describe('insideFrame', () => {
	it('tells a page in a frame from a page of its own', () => {
		const own = {} as Window;

		Object.assign(own, { top: own, self: own });
		expect(insideFrame(own)).toBe(false);
		expect(insideFrame({ top: {}, self: {} } as unknown as Window)).toBe(true);
	});

	it('counts a frame whose top it may not read as a frame', () => {
		const framed = { self: {} } as unknown as Window;

		Object.defineProperty(framed, 'top', { get: () => { throw new Error('cross-origin'); } });
		expect(insideFrame(framed)).toBe(true);
	});
});

describe('readRoomSystemCall', () => {
	const answer = (ok: boolean, body: unknown) => vi.fn(async () => ({ ok, json: async () => body }) as unknown as Response);

	it('asks the SIP gateway which room system and room the call is', async () => {
		const fetchFn = answer(true, { name: 'PCSS 026a', room: 'test-vcc' });

		expect(await readRoomSystemCall('https://sip.example.org', 'abc123', fetchFn)).toEqual({ name: 'PCSS 026a', room: 'test-vcc' });
		expect(fetchFn).toHaveBeenCalledWith('https://sip.example.org/signin/info?gw_id=abc123');
	});

	it('knows no call when the SIP gateway does not, answers something else, or cannot be reached', async () => {
		expect(await readRoomSystemCall('https://sip.example.org', 'abc123', answer(false, {}))).toBeUndefined();
		expect(await readRoomSystemCall('https://sip.example.org', 'abc123', answer(true, { name: 'PCSS 026a', room: '' }))).toBeUndefined();
		expect(await readRoomSystemCall('https://sip.example.org', 'abc123', answer(true, { name: 5, room: 'r' }))).toBeUndefined();
		expect(await readRoomSystemCall('https://sip.example.org', 'abc123', vi.fn(async () => {
			throw new Error('offline');
		}))).toBeUndefined();
	});
});

describe('handOverSignIn', () => {
	it('posts the gateway id and the token to the SIP gateway as a page navigation', () => {
		const inputs: Array<{ type?: string; name?: string; value?: string }> = [];
		const form = { method: '', action: '', appendChild: (input: object) => inputs.push(input), submit: vi.fn() };
		const doc = {
			createElement: (tag: string) => (tag === 'form' ? form : {}),
			body: { appendChild: vi.fn() }
		} as unknown as Document;

		handOverSignIn('https://sip.example.org', 'abc123', 'jwt', doc);

		expect(form.method).toBe('post');
		expect(form.action).toBe('https://sip.example.org/signin');
		expect(inputs).toEqual([
			{ type: 'hidden', name: 'gw_id', value: 'abc123' },
			{ type: 'hidden', name: 'token', value: 'jwt' }
		]);
		expect(doc.body.appendChild).toHaveBeenCalledWith(form);
		expect(form.submit).toHaveBeenCalled();
	});
});
