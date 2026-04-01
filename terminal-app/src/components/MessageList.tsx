import React from 'react'
import { Box, Text } from 'ink'
import type { ChatMessage } from '../types/message.js'
import { UserMessage } from './UserMessage.js'
import { AssistantMessage } from './AssistantMessage.js'
import { SystemMessage } from './SystemMessage.js'
import { ToolUse, ToolResult } from './ToolMessage.js'
import { Spinner } from './Spinner.js'

interface Props {
	messages: ChatMessage[]
	isLoading: boolean
	streamingText: string
	model: string
}

export function MessageList({ messages, isLoading, streamingText, model }: Props) {
	return (
		<Box flexDirection="column" flexGrow={1}>
			{messages.map((msg, i) => {
				switch (msg.role) {
					case 'user':
						return <UserMessage key={i} message={msg} />
					case 'assistant':
						return <AssistantMessage key={i} message={msg} />
					case 'system':
						return <SystemMessage key={i} message={msg} />
					case 'tool_use':
						return <ToolUse key={i} message={msg} />
					case 'tool_result':
						return <ToolResult key={i} message={msg} />
				}
			})}

			{/* Streaming response */}
			{isLoading && streamingText && (
				<Box flexDirection="column" marginBottom={1}>
					<Text dimColor>{model}</Text>
					<Text>{streamingText}</Text>
				</Box>
			)}

			{/* Loading spinner */}
			{isLoading && !streamingText && (
				<Spinner label="Thinking..." />
			)}
		</Box>
	)
}
