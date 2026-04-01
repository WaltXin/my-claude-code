import type OpenAI from 'openai'
import { getClient } from './client.js'
import { mcpToolsToOpenAI, parseToolCallName } from './tools.js'
import { callTool } from '../mcp/client.js'
import type { McpConnection, McpTool } from '../mcp/types.js'
import type { ChatMessage, ToolCall } from '../types/message.js'

const MAX_TOOL_TURNS = 10

export type StreamEvent =
	| { type: 'text_delta'; text: string }
	| { type: 'tool_calls'; toolCalls: ToolCall[] }
	| { type: 'tool_result'; toolCallId: string; toolName: string; content: string; isError?: boolean }
	| { type: 'done'; content: string; model?: string; toolCalls?: ToolCall[] }
	| { type: 'error'; message: string }

/**
 * Convert our internal messages to OpenAI API format.
 */
function toOpenAIMessages(
	messages: ChatMessage[],
	systemPrompt?: string,
): OpenAI.Chat.Completions.ChatCompletionMessageParam[] {
	const result: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = []

	if (systemPrompt) {
		result.push({ role: 'system', content: systemPrompt })
	}

	for (const msg of messages) {
		switch (msg.role) {
			case 'user':
				result.push({ role: 'user', content: msg.content })
				break
			case 'assistant':
				if (msg.toolCalls?.length) {
					result.push({
						role: 'assistant',
						content: msg.content || null,
						tool_calls: msg.toolCalls.map((tc) => ({
							id: tc.id,
							type: 'function' as const,
							function: tc.function,
						})),
					})
				} else {
					result.push({ role: 'assistant', content: msg.content })
				}
				break
			case 'tool_result':
				result.push({
					role: 'tool',
					tool_call_id: msg.toolCallId,
					content: msg.content,
				})
				break
			// system and tool_use messages are not sent to the API
		}
	}

	return result
}

/**
 * Async generator that streams chat completions from the OpenAI-compatible API.
 * Handles tool call loops: if the model requests tools, calls them via MCP and re-queries.
 */
export async function* streamChat(params: {
	messages: ChatMessage[]
	model: string
	systemPrompt?: string
	mcpTools: McpTool[]
	mcpConnections: McpConnection[]
	signal?: AbortSignal
}): AsyncGenerator<StreamEvent> {
	const { model, systemPrompt, mcpTools, mcpConnections, signal } = params
	const client = getClient()
	const openaiTools = mcpTools.length > 0 ? mcpToolsToOpenAI(mcpTools) : undefined

	// Working copy of messages that grows with tool results
	let workingMessages = [...params.messages]
	let turns = 0

	while (turns < MAX_TOOL_TURNS) {
		turns++
		const apiMessages = toOpenAIMessages(workingMessages, systemPrompt)

		let fullContent = ''
		const toolCalls: ToolCall[] = []
		const toolCallChunks: Record<number, { id: string; name: string; args: string }> = {}

		try {
			const stream = await client.chat.completions.create(
				{
					model,
					messages: apiMessages,
					stream: true,
					...(openaiTools?.length ? { tools: openaiTools } : {}),
				},
				{ signal },
			)

			for await (const chunk of stream) {
				const delta = chunk.choices[0]?.delta
				if (!delta) continue

				// Streaming text
				if (delta.content) {
					fullContent += delta.content
					yield { type: 'text_delta', text: delta.content }
				}

				// Streaming tool calls
				if (delta.tool_calls) {
					for (const tc of delta.tool_calls) {
						const idx = tc.index
						if (!toolCallChunks[idx]) {
							toolCallChunks[idx] = {
								id: tc.id ?? '',
								name: tc.function?.name ?? '',
								args: '',
							}
						}
						if (tc.id) toolCallChunks[idx].id = tc.id
						if (tc.function?.name) toolCallChunks[idx].name = tc.function.name
						if (tc.function?.arguments) toolCallChunks[idx].args += tc.function.arguments
					}
				}
			}
		} catch (err: any) {
			if (err.name === 'AbortError') {
				yield { type: 'done', content: fullContent }
				return
			}
			yield { type: 'error', message: err.message ?? 'Unknown error' }
			return
		}

		// Assemble complete tool calls
		for (const tc of Object.values(toolCallChunks)) {
			toolCalls.push({
				id: tc.id,
				function: { name: tc.name, arguments: tc.args },
			})
		}

		// No tool calls — we're done
		if (toolCalls.length === 0) {
			yield { type: 'done', content: fullContent, model }
			return
		}

		// Tool calls detected — notify UI
		yield { type: 'tool_calls', toolCalls }

		// Add assistant message with tool calls to working messages
		workingMessages.push({
			role: 'assistant',
			content: fullContent,
			timestamp: Date.now(),
			model,
			toolCalls,
		})

		// Execute each tool call
		for (const tc of toolCalls) {
			const parsed = parseToolCallName(tc.function.name)
			if (!parsed) {
				const errorContent = `Unknown tool: ${tc.function.name}`
				yield { type: 'tool_result', toolCallId: tc.id, toolName: tc.function.name, content: errorContent, isError: true }
				workingMessages.push({
					role: 'tool_result',
					toolCallId: tc.id,
					content: errorContent,
					isError: true,
					timestamp: Date.now(),
				})
				continue
			}

			const conn = mcpConnections.find((c) => c.name === parsed.serverName && c.status === 'connected')
			if (!conn) {
				const errorContent = `MCP server not connected: ${parsed.serverName}`
				yield { type: 'tool_result', toolCallId: tc.id, toolName: parsed.toolName, content: errorContent, isError: true }
				workingMessages.push({
					role: 'tool_result',
					toolCallId: tc.id,
					content: errorContent,
					isError: true,
					timestamp: Date.now(),
				})
				continue
			}

			try {
				const args = JSON.parse(tc.function.arguments)
				const result = await callTool(conn, parsed.toolName, args)
				const content = typeof result === 'string' ? result : JSON.stringify(result)
				yield { type: 'tool_result', toolCallId: tc.id, toolName: parsed.toolName, content }
				workingMessages.push({
					role: 'tool_result',
					toolCallId: tc.id,
					content,
					timestamp: Date.now(),
				})
			} catch (err: any) {
				const errorContent = `Tool error: ${err.message ?? 'Unknown error'}`
				yield { type: 'tool_result', toolCallId: tc.id, toolName: parsed.toolName, content: errorContent, isError: true }
				workingMessages.push({
					role: 'tool_result',
					toolCallId: tc.id,
					content: errorContent,
					isError: true,
					timestamp: Date.now(),
				})
			}
		}

		// Reset for next turn — the loop continues to re-query with tool results
		fullContent = ''
	}

	yield { type: 'error', message: `Exceeded maximum tool turns (${MAX_TOOL_TURNS})` }
}
