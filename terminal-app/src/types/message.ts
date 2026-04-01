export interface UserMessage {
	role: 'user'
	content: string
	timestamp: number
}

export interface AssistantMessage {
	role: 'assistant'
	content: string
	timestamp: number
	model?: string
	toolCalls?: ToolCall[]
}

export interface ToolCall {
	id: string
	function: { name: string; arguments: string }
}

export interface ToolUseMessage {
	role: 'tool_use'
	toolCallId: string
	toolName: string
	args: Record<string, unknown>
	timestamp: number
}

export interface ToolResultMessage {
	role: 'tool_result'
	toolCallId: string
	content: string
	isError?: boolean
	timestamp: number
}

export interface SystemMessage {
	role: 'system'
	content: string
	level: 'info' | 'warning' | 'error'
	timestamp: number
}

export type ChatMessage =
	| UserMessage
	| AssistantMessage
	| SystemMessage
	| ToolUseMessage
	| ToolResultMessage
