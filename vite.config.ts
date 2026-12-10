import { defineConfig } from 'vite-plus';

export default defineConfig({
	pack: {
		entry: 'src/**/{GET,POST,PUT,DELETE}/index.ts',
		dts: true,
		format: ['esm'],
		target: ['es2023'], // sync with tsconfig.lib.json's lib
		platform: 'neutral',
		exports: true,
		publint: true,
		attw: { profile: 'esm-only' },
	},
	fmt: {
		printWidth: 100,
		quoteProps: 'consistent',
		singleQuote: true,
		sortImports: { newlinesBetween: false },
		sortPackageJson: true,
		trailingComma: 'all',
		useTabs: true,
	},
	lint: {
		options: {
			typeAware: true,
			typeCheck: true,
		},
	},
});
