// terminal-app/build.ts
// Usage: bun terminal-app/build.ts [--watch]
//
// Builds the terminal chat app using the same esbuild pipeline as the main
// Claude Code CLI, so all src/ imports resolve correctly.

import * as esbuild from 'esbuild'
import { resolve, dirname } from 'path'
import { chmodSync, readFileSync, existsSync, writeFileSync } from 'fs'
import { fileURLToPath } from 'url'

const __dir: string =
	(import.meta as any).dir ??
	(import.meta as any).dirname ??
	dirname(fileURLToPath(import.meta.url))

const ROOT = resolve(__dir, '..')
const watch = process.argv.includes('--watch')

// ── Plugin: resolve bare 'src/' imports (tsconfig baseUrl: ".") ──
const srcResolverPlugin: esbuild.Plugin = {
	name: 'src-resolver',
	setup(build) {
		build.onResolve({ filter: /^src\// }, (args) => {
			const basePath = resolve(ROOT, args.path)
			if (existsSync(basePath)) return { path: basePath }

			const withoutExt = basePath.replace(/\.(js|jsx)$/, '')
			for (const ext of ['.ts', '.tsx', '.js', '.jsx']) {
				const candidate = withoutExt + ext
				if (existsSync(candidate)) return { path: candidate }
			}
			for (const ext of ['.ts', '.tsx', '.js', '.jsx']) {
				const candidate = resolve(withoutExt, 'index' + ext)
				if (existsSync(candidate)) return { path: candidate }
			}
			return { path: args.path, namespace: 'stub-module' }
		})
	},
}

// ── Plugin: stub missing internal modules ──
const stubMissingPlugin: esbuild.Plugin = {
	name: 'stub-missing',
	setup(build) {
		const antStubPath = resolve(ROOT, 'src/shims/ant-stub.ts')
		build.onResolve({ filter: /^@ant\// }, () => ({ path: antStubPath }))

		build.onResolve({ filter: /^\.\.?\/.*\.(js|ts|tsx|jsx|txt|md)$/ }, (args) => {
			const importerDir = dirname(args.importer)
			const rawPath = resolve(importerDir, args.path)

			if (existsSync(rawPath)) return undefined

			if (args.path.endsWith('.js') || args.path.endsWith('.jsx')) {
				const withoutExt = rawPath.replace(/\.(js|jsx)$/, '')
				for (const ext of ['.ts', '.tsx', '.js', '.jsx']) {
					if (existsSync(withoutExt + ext)) return undefined
				}
				for (const ext of ['.ts', '.tsx', '.js', '.jsx']) {
					if (existsSync(resolve(withoutExt, 'index' + ext))) return undefined
				}
			}

			const isText = args.path.endsWith('.txt') || args.path.endsWith('.md')
			const isDts = args.path.endsWith('.d.ts')
			return {
				path: args.path,
				namespace: isDts ? 'stub-empty' : isText ? 'stub-text' : 'stub-module',
			}
		})

		build.onLoad({ filter: /.*/, namespace: 'stub-empty' }, () => ({
			contents: '',
			loader: 'js',
		}))
		build.onLoad({ filter: /.*/, namespace: 'stub-text' }, () => ({
			contents: 'export default "";',
			loader: 'js',
		}))
		build.onLoad({ filter: /.*/, namespace: 'stub-module' }, (args) => ({
			contents: `// Stub: ${args.path}\nexport default {};`,
			loader: 'js',
		}))
	},
}

const buildOptions: esbuild.BuildOptions = {
	entryPoints: [resolve(__dir, 'src/index.tsx')],
	bundle: true,
	platform: 'node',
	target: ['node20', 'es2022'],
	format: 'esm',
	outdir: resolve(__dir, 'dist'),
	outExtension: { '.js': '.mjs' },
	splitting: false,
	plugins: [srcResolverPlugin, stubMissingPlugin],
	tsconfig: resolve(ROOT, 'tsconfig.json'),

	alias: {
		'bun:bundle': resolve(ROOT, 'src/shims/bun-bundle.ts'),
		'color-diff-napi': resolve(ROOT, 'src/shims/color-diff-napi.ts'),
	},

	external: [
		'fs', 'path', 'os', 'crypto', 'child_process', 'http', 'https',
		'net', 'tls', 'url', 'util', 'stream', 'events', 'buffer',
		'querystring', 'readline', 'zlib', 'assert', 'tty', 'worker_threads',
		'perf_hooks', 'async_hooks', 'dns', 'dgram', 'cluster',
		'string_decoder', 'module', 'vm', 'constants', 'domain',
		'console', 'process', 'v8', 'inspector',
		'node:*',
		'fsevents', 'sharp', 'node-pty', 'image-processor-napi',
		'audio-capture-napi', 'modifiers-napi',
		'@anthropic-ai/sandbox-runtime', '@anthropic-ai/claude-agent-sdk', '@anthropic-ai/mcpb',
		'@ant/*',
		'@anthropic-ai/bedrock-sdk', '@anthropic-ai/foundry-sdk', '@anthropic-ai/vertex-sdk',
		'@aws-sdk/client-bedrock', '@aws-sdk/client-bedrock-runtime', '@aws-sdk/client-sts',
		'@aws-sdk/credential-provider-node', '@azure/identity', '@smithy/core',
		'@smithy/node-http-handler', 'google-auth-library',
		'@opentelemetry/exporter-logs-otlp-grpc', '@opentelemetry/exporter-logs-otlp-http',
		'@opentelemetry/exporter-logs-otlp-proto', '@opentelemetry/exporter-metrics-otlp-grpc',
		'@opentelemetry/exporter-metrics-otlp-http', '@opentelemetry/exporter-metrics-otlp-proto',
		'@opentelemetry/exporter-prometheus', '@opentelemetry/exporter-trace-otlp-grpc',
		'@opentelemetry/exporter-trace-otlp-http', '@opentelemetry/exporter-trace-otlp-proto',
		'@alcalzone/ansi-tokenize', 'asciichart', 'bidi-js', 'env-paths', 'fflate',
		'https-proxy-agent', 'indent-string', 'lru-cache', 'shell-quote',
		'turndown', 'vscode-jsonrpc', 'xss',
	],

	jsx: 'automatic',
	sourcemap: 'external',
	treeShaking: true,

	define: {
		'MACRO.VERSION': '"0.1.0"',
		'MACRO.PACKAGE_URL': '"terminal-chat"',
		'MACRO.ISSUES_EXPLAINER': '"https://github.com"',
		'process.env.USER_TYPE': '"external"',
		'process.env.NODE_ENV': '"development"',
	},

	banner: { js: '#!/usr/bin/env node\n' },
	resolveExtensions: ['.tsx', '.ts', '.jsx', '.js', '.json'],
	logLevel: 'info',
	metafile: true,
}

async function main() {
	if (watch) {
		const ctx = await esbuild.context(buildOptions)
		await ctx.watch()
		console.log('Watching for changes...')
	} else {
		const startTime = Date.now()
		const result = await esbuild.build(buildOptions)

		if (result.errors.length > 0) {
			console.error('Build failed')
			process.exit(1)
		}

		const outPath = resolve(__dir, 'dist/index.mjs')
		try { chmodSync(outPath, 0o755) } catch {}

		// Fix lodash-es CJS detection
		let code = readFileSync(outPath, 'utf-8')
		code = code
			.replace(/\btypeof exports\s*==/g, '"undefined" ==')
			.replace(/\btypeof module\s*==/g, '"undefined" ==')
		writeFileSync(outPath, code)
		writeFileSync(resolve(__dir, 'dist/package.json'), JSON.stringify({ type: 'module' }, null, 2))

		const elapsed = Date.now() - startTime
		if (result.metafile) {
			for (const [file, info] of Object.entries(result.metafile.outputs)) {
				if (file.endsWith('.mjs')) {
					const sizeMB = ((info as { bytes: number }).bytes / 1024 / 1024).toFixed(2)
					console.log(`\n  ${file}: ${sizeMB} MB`)
				}
			}
		}
		console.log(`\nBuild complete in ${elapsed}ms → terminal-app/dist/`)
	}
}

main().catch((err) => { console.error(err); process.exit(1) })
