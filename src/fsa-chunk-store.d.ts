/* eslint-disable no-unused-vars */
declare module 'fsa-chunk-store' {
	type Callback<T = void> = (error: Error | null, value?: T) => void;

	export default class FSAChunkStore {
		constructor(chunkLength: number, opts?: {
			name?: string,
			length?: number,
			rootDir?: Promise<FileSystemDirectoryHandle>,
		});
		put(index: number, buf: Uint8Array, cb?: Callback): Promise<Error | null>;
		get(index: number, opts?: { offset?: number, length?: number } | null, cb?: Callback<Uint8Array>): Promise<Uint8Array | Error>;
		close(cb?: Callback): Promise<void>;
		destroy(cb?: Callback): Promise<void>;
	}
}
