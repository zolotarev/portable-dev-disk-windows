const esbuild = require('esbuild');
const { copy } = require('esbuild-plugin-copy')

let watch = false;
if (process.argv.includes('--watch')) {
	watch = true;
}

esbuild.context({
	entryPoints: ['src/main.ts'],
	bundle: true,
	platform: 'node',
	outdir: 'dist',
	external: ['vscode', 'electron'],
	format: 'cjs',
	sourcemap: watch,
	plugins: [
		copy({
			// this is equal to process.cwd(), which means we use cwd path as base path to resolve `to` path
			// if not specified, this plugin uses ESBuild.build outdir/outfile options as base path.
			resolveFrom: 'cwd',
			assets: {
				from: ['./node_modules/@byted-icube/vfox/dist/binary/*'],
				to: ['./dist/binary'],
			},
		}),
	],
}).then(async (ctx) => {
	if (watch) {
		await ctx.watch()
	} else {
		await ctx.rebuild()
		await ctx.dispose()
	}
})

