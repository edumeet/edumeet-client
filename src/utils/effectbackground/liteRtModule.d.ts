// Types for liteRtModule.js, written by hand for the few calls the person model makes.
//
// Why not the package's own types: @litertjs/core 2.6.0 changes the global constructors of Uint8Array, Float32Array
// and the other typed arrays (a "declare global" in its index.d.ts), so that new Uint8Array(buffer) gives
// Uint8Array<ArrayBufferLike> everywhere in the client and unrelated code stops compiling. liteRtModule.js is
// therefore kept out of the TypeScript program (tsconfig.json, "exclude") and TypeScript only sees this file.
// When LiteRT.js is updated, check these signatures against node_modules/@litertjs/core/dist/index.d.ts.

export interface LiteRtTensor {
	toTypedArray(): Float32Array | Int32Array;
	delete(): void;
}

export interface LiteRtTensorConstructor {
	// eslint-disable-next-line no-unused-vars
	new (data: Float32Array, shape: number[]): LiteRtTensor;
}

export interface LiteRtCompiledModel {
	// eslint-disable-next-line no-unused-vars
	run(input: LiteRtTensor): Promise<LiteRtTensor[]>;
	delete(): void;
}

export interface LiteRtCompileOptions {
	accelerator: 'wasm' | 'webgpu';
	cpuOptions?: { numThreads?: number };
}

// path: the directory with the runtime's wasm files, or the address of one of its .js files.
// eslint-disable-next-line no-unused-vars
export function loadLiteRt(path: string): Promise<unknown>;
// eslint-disable-next-line no-unused-vars
export function loadAndCompile(model: string | Uint8Array, options: LiteRtCompileOptions): Promise<LiteRtCompiledModel>;
export const Tensor: LiteRtTensorConstructor;
