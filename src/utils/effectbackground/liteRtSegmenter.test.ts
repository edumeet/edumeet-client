import { afterEach, describe, expect, it, vi } from 'vitest';
import { isLiteRtSegmenterAtHand } from './liteRtSegmenter';

const MODEL = '/model/pp_humanseg_v2_lite_portrait_256x144.tflite';
const WASM = '/litert/litert_wasm_internal.wasm';
const COMPAT_WASM = '/litert/litert_wasm_compat_internal.wasm';

type Headers = Record<string, string>;

// A browser and a server: what the cache holds, and what the server would send now. Headers only.
const stubFetch = (cache: Record<string, Headers>, server: Record<string, Headers>) => {
	const asked: string[] = [];

	vi.stubGlobal('fetch', async (path: string, init: RequestInit = {}) => {
		asked.push(`${init.method ?? 'GET'} ${init.cache} ${path}`);

		if (init.cache === 'only-if-cached') {
			// A browser rejects when it has no copy.
			if (!cache[path]) throw new TypeError('Failed to fetch');

			return new Response('', { headers: cache[path] });
		}
		if (init.method !== 'HEAD' || init.cache !== 'no-store') throw new Error(`unexpected request: ${path}`);
		if (!server[path]) return new Response(null, { status: 404 });

		return new Response(null, { headers: server[path] });
	});

	return asked;
};

afterEach(() => vi.unstubAllGlobals());

describe('isLiteRtSegmenterAtHand', () => {
	it('is true when the model and the runtime are in the cache as the server has them', async () => {
		const files = { [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: '"b-2"' } };

		stubFetch(files, files);

		expect(await isLiteRtSegmenterAtHand()).toBe(true);
	});

	it('asks for nothing else when the model is not in the cache', async () => {
		const asked = stubFetch({}, { [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: '"b-2"' } });

		expect(await isLiteRtSegmenterAtHand()).toBe(false);
		expect(asked).toEqual([ `GET only-if-cached ${MODEL}` ]);
	});

	it('is false when the cache kept the model but not the runtime', async () => {
		const files = { [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: '"b-2"' } };
		const asked = stubFetch({ [MODEL]: files[MODEL] }, files);

		expect(await isLiteRtSegmenterAtHand()).toBe(false);
		// The server is not asked.
		expect(asked.filter((request) => request.startsWith('HEAD'))).toEqual([]);
	});

	it('takes the second variant of the runtime as well', async () => {
		const files = { [MODEL]: { etag: '"a-1"' }, [COMPAT_WASM]: { etag: '"c-3"' } };

		stubFetch(files, files);

		expect(await isLiteRtSegmenterAtHand()).toBe(true);
	});

	it('is false when the server has another runtime file now', async () => {
		stubFetch(
			{ [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: '"b-2"' } },
			{ [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: '"b-9"' } },
		);

		expect(await isLiteRtSegmenterAtHand()).toBe(false);
	});

	it('is false when the server has another model file now', async () => {
		stubFetch(
			{ [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: '"b-2"' } },
			{ [MODEL]: { etag: '"a-9"' }, [WASM]: { etag: '"b-2"' } },
		);

		expect(await isLiteRtSegmenterAtHand()).toBe(false);
	});

	it('takes a weak and a strong ETag of the same file as equal (a server that compresses)', async () => {
		stubFetch(
			{ [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: 'W/"b-2"' } },
			{ [MODEL]: { etag: 'W/"a-1"' }, [WASM]: { etag: '"b-2"' } },
		);

		expect(await isLiteRtSegmenterAtHand()).toBe(true);
	});

	it('compares Last-Modified where there is no ETag', async () => {
		const files = { [MODEL]: { 'last-modified': 'Wed, 16 Dec 2026 09:16:03 GMT' }, [WASM]: { 'last-modified': 'Wed, 16 Dec 2026 09:16:03 GMT' } };

		stubFetch(files, files);
		expect(await isLiteRtSegmenterAtHand()).toBe(true);

		stubFetch(files, { ...files, [WASM]: { 'last-modified': 'Thu, 17 Dec 2026 09:16:03 GMT' } });
		expect(await isLiteRtSegmenterAtHand()).toBe(false);
	});

	it('is false when the server sends nothing to compare', async () => {
		const files = { [MODEL]: {}, [WASM]: {} };

		stubFetch(files, files);

		expect(await isLiteRtSegmenterAtHand()).toBe(false);
	});

	it('is false when the server cannot be reached', async () => {
		stubFetch({ [MODEL]: { etag: '"a-1"' }, [WASM]: { etag: '"b-2"' } }, {});

		expect(await isLiteRtSegmenterAtHand()).toBe(false);
	});
});
