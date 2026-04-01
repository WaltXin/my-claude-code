#!/usr/bin/env npx tsx
import { Command } from '@commander-js/extra-typings'
import { render } from 'ink'
import React from 'react'
import { App } from './app.js'
import { createClient } from './llm/client.js'
import { initCommands } from './commands/registry.js'
import type { AppConfig } from './types/config.js'

const program = new Command()
	.name('terminal-chat')
	.description('Terminal chat application with LLM and MCP support')
	.version('0.1.0')
	.option('-m, --model <model>', 'Model to use', 'gpt-4o')
	.option('-k, --api-key <key>', 'API key (or set OPENAI_API_KEY env)')
	.option('-u, --base-url <url>', 'API base URL (or set OPENAI_BASE_URL env)', 'https://api.openai.com/v1')
	.option('-s, --system <prompt>', 'System prompt')
	.action(async (opts) => {
		const config: AppConfig = {
			apiKey: opts.apiKey ?? process.env.OPENAI_API_KEY ?? '',
			baseUrl: opts.baseUrl ?? process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1',
			model: opts.model ?? 'gpt-4o',
			systemPrompt: opts.system,
		}

		if (!config.apiKey) {
			console.error('Error: API key required. Set OPENAI_API_KEY or use --api-key')
			process.exit(1)
		}

		// Initialize OpenAI client
		createClient(config)

		// Initialize command registry (MCP commands added later by McpContext)
		initCommands({
			getConnections: () => [], // Will be updated by McpContext
			reconnect: async () => {},
		})

		// Render the app
		const { waitUntilExit } = render(<App config={config} />)
		await waitUntilExit()
	})

program.parse()
