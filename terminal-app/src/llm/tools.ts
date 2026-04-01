import type { McpTool } from '../mcp/types.js'
import type OpenAI from 'openai'

/**
 * Convert MCP tools to OpenAI function-calling format.
 * Tool names are prefixed: mcp__<serverName>__<toolName>
 */
export function mcpToolsToOpenAI(
	tools: McpTool[],
): OpenAI.Chat.Completions.ChatCompletionTool[] {
	return tools.map((tool) => ({
		type: 'function' as const,
		function: {
			name: `mcp__${normalize(tool.serverName)}__${tool.name}`,
			description: (tool.description ?? '').slice(0, 2048),
			parameters: tool.inputSchema as Record<string, unknown>,
		},
	}))
}

/**
 * Parse a prefixed tool name back to server + tool name.
 */
export function parseToolCallName(name: string): {
	serverName: string
	toolName: string
} | null {
	const match = name.match(/^mcp__(.+?)__(.+)$/)
	if (!match) return null
	return { serverName: match[1], toolName: match[2] }
}

function normalize(name: string): string {
	return name.replace(/[^a-zA-Z0-9_-]/g, '_')
}
