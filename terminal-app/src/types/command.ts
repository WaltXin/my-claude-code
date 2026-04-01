import type React from 'react'
import type { ChatMessage } from './message.js'
import type { McpConnection } from '../mcp/types.js'

export interface CommandContext {
	messages: ChatMessage[]
	setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
	model: string
	setModel: (model: string) => void
	mcpConnections: McpConnection[]
	addSystemMessage: (content: string, level?: 'info' | 'warning' | 'error') => void
}

interface CommandBase {
	name: string
	description: string
	aliases?: string[]
	isHidden?: boolean
	argumentHint?: string
}

export interface PromptCommand extends CommandBase {
	type: 'prompt'
	getPrompt(args: string): Promise<string>
}

export interface LocalCommand extends CommandBase {
	type: 'local'
	call(args: string, ctx: CommandContext): Promise<LocalCommandResult>
}

export interface LocalJSXCommand extends CommandBase {
	type: 'local-jsx'
	call(
		args: string,
		ctx: CommandContext,
		onDone: (result?: string) => void,
	): React.ReactNode
}

export type Command = PromptCommand | LocalCommand | LocalJSXCommand

export type LocalCommandResult =
	| { type: 'text'; value: string }
	| { type: 'clear' }
	| { type: 'skip' }
