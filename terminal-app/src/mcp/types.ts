import type { Client } from '@modelcontextprotocol/sdk/client/index.js'

export interface McpConnection {
	name: string
	client: Client
	status: 'connected' | 'failed' | 'pending'
	error?: string
	tools: McpTool[]
	prompts: McpPrompt[]
	cleanup: () => Promise<void>
}

export interface McpTool {
	name: string
	description?: string
	inputSchema: Record<string, unknown>
	serverName: string
}

export interface McpPrompt {
	name: string
	description?: string
	arguments?: { name: string; required?: boolean }[]
	serverName: string
}
