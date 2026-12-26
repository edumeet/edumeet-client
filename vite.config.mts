import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin, /* splitVendorChunkPlugin */ } from 'vite';
import react from '@vitejs/plugin-react';
import eslint from 'vite-plugin-eslint';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { visualizer } from "rollup-plugin-visualizer";

// The background effects' person model runs in LiteRT.js, which loads its wasm at run time from a directory of the
// site. The files come from the npm package, so that they always match the JavaScript half in the bundle: served from
// node_modules by the dev server, copied to build/litert/ by the build. Two variants, the browser picks one: with
// relaxed SIMD (Chrome) and without (Firefox, Safari).
const liteRtDir = path.resolve('node_modules/@litertjs/core/wasm');
const liteRtFiles = [
	'litert_wasm_internal.js',
	'litert_wasm_internal.wasm',
	'litert_wasm_compat_internal.js',
	'litert_wasm_compat_internal.wasm',
];

const liteRtRuntime = (): Plugin => ({
	name: 'litert-runtime',
	configureServer(server) {
		server.middlewares.use('/litert', (req, res, next) => {
			const name = path.basename((req.url ?? '').split('?')[0]);

			if (!liteRtFiles.includes(name)) return next();

			res.setHeader('Content-Type', name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript');
			fs.createReadStream(path.join(liteRtDir, name)).pipe(res);
		});
	},
	generateBundle() {
		for (const name of liteRtFiles)
			this.emitFile({ type: 'asset', fileName: `litert/${name}`, source: fs.readFileSync(path.join(liteRtDir, name)) });
	},
});

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [
		react({ babel: { parserOpts: {} } }),
		eslint(),
		basicSsl(),
		liteRtRuntime(),
/* 		splitVendorChunkPlugin(),
 */		visualizer({
			emitFile: false,
			filename: "stats.html",
		})

	],
	server: {
		https: true,
		port: 4443,
		host: true,
		hmr: {
			path: '/vite/'
		}
	},
	resolve: {
		tsconfigPaths: true,
		alias: {
			'webtorrent': 'webtorrent/dist/webtorrent.min.js',
			'moment': 'moment/min/moment-with-locales',
		},
	},
	build: {
		rollupOptions: {
			output: {
				manualChunks(id: string) {
					if (
						id.includes('ortc-p2p')
					) {
						return '@ortc-p2p';
					}
					
				},
			},
		},
		outDir: 'build',
	},
});
