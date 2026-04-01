import React from 'react'
import { Box, Text } from 'ink'
import type { ToolUseMessage, ToolResultMessage } from '../types/message.js'

export function ToolUse({ message }: { message: ToolUseMessage }) {
	return (
		<Box flexDirection="column" marginBottom={1}>
			<Text color="magenta">
				{'⚡ '}
				<Text bold>{message.toolName}</Text>
			</Text>
			<Text dimColor>
				{JSON.stringify(message.args, null, 2).slice(0, 200)}
			</Text>
		</Box>
	)
}

export function ToolResult({ message }: { message: ToolResultMessage }) {
	return (
		<Box flexDirection="column" marginBottom={1}>
			<Text color={message.isError ? 'red' : 'green'}>
				{message.isError ? '✗ Tool error' : '✓ Tool result'}
			</Text>
			<Text dimColor>
				{message.content.slice(0, 500)}
				{message.content.length > 500 ? '...' : ''}
			</Text>
		</Box>
	)
}
