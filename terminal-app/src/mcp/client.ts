import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { SSEClientTransport } from '@modelcontextprotocol/sdk/client/sse.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import type { McpServerConfig } from '../types/config.js'
import type { McpConnection, McpTool, McpPrompt } from './types.js'

const CONNECTION_TIMEOUT_MS = 30_000

/**
 * Connect to a single MCP server.
 */
export async function connectToServer(
	name: string,
	config: McpServerConfig,
): Promise<McpConnection> {
	const client = new Client({ name: `terminal-chat-${name}`, version: '1.0.0' })
	let cleanup: () => Promise<void>

	const type = config.type ?? 'stdio'

	if (type === 'stdio' && 'command' in config) {
		const transport = new StdioClientTransport({
			command: config.command,
			args: config.args ?? [],
			env: { ...process.env, ...(config.env ?? {}) } as Record<string, string>,
		})
		cleanup = async () => {
			await transport.close()
		}
		await Promise.race([
			client.connect(transport),
			timeout(CONNECTION_TIMEOUT_MS),
		])
	} else if (type === 'sse' && 'url' in config) {
		const transport = new SSEClientTransport(new URL(config.url))
		cleanup = async () => {
			await transport.close()
		}
		await Promise.race([
			client.connect(transport),
			timeout(CONNECTION_TIMEOUT_MS),
		])
	} else if (type === 'http' && 'url' in config) {
		const transport = new StreamableHTTPClientTransport(new URL(config.url))
		cleanup = async () => {
			await transport.close()
		}
		await Promise.race([
			client.connect(transport),
			timeout(CONNECTION_TIMEOUT_MS),
		])
	} else {
		throw new Error(`Unsupported MCP server type: ${type}`)
	}

	return {
		name,
		client,
		status: 'connected',
		tools: [],
		prompts: [],
		cleanup: cleanup!,
	}
}

/**
 * Fetch tools from a connected MCP server.
 */
export async function fetchTools(conn: McpConnection): Promise<McpTool[]> {
	try {
		const caps = conn.client.getServerCapabilities?.()
		if (caps && !caps.tools) return []

		const result = await conn.client.listTools()
		return (result.tools ?? []).map((tool) => ({
			name: tool.name,
			description: tool.description,
			inputSchema: (tool.inputSchema ?? {}) as Record<string, unknown>,
			serverName: conn.name,
		}))
	} catch {
		return []
	}
}

/**
 * Fetch prompts from a connected MCP server.
 */
export async function fetchPrompts(conn: McpConnection): Promise<McpPrompt[]> {
	try {
		const caps = conn.client.getServerCapabilities?.()
		if (caps && !caps.prompts) return []

		const result = await conn.client.listPrompts()
		return (result.prompts ?? []).map((prompt) => ({
			name: prompt.name,
			description: prompt.description,
			arguments: prompt.arguments?.map((a) => ({
				name: a.name,
				required: a.required,
			})),
			serverName: conn.name,
		}))
	} catch {
		return []
	}
}

/**
 * Call a tool on a connected MCP server.
 */
export async function callTool(
	conn: McpConnection,
	toolName: string,
	args: Record<string, unknown>,
): Promise<string> {
	const result = await conn.client.callTool({ name: toolName, arguments: args })

	// Extract text content from the result
	if (Array.isArray(result.content)) {
		return result.content
			.map((block: any) => {
				if (block.type === 'text') return block.text
				if (block.type === 'image') return `[Image: ${block.mimeType}]`
				return JSON.stringify(block)
			})
			.join('\n')
	}

	return typeof result.content === 'string'
		? result.content
		: JSON.stringify(result.content)
}

function timeout(ms: number): Promise<never> {
	return new Promise((_, reject) =>
		setTimeout(() => reject(new Error(`Connection timed out after ${ms}ms`)), ms),
	)
}
