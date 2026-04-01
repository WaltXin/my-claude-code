import React from 'react'
import { Box, Text } from 'ink'
import type { AssistantMessage as AssistantMessageType } from '../types/message.js'

interface Props {
	message: AssistantMessageType
}

export function AssistantMessage({ message }: Props) {
	return (
		<Box flexDirection="column" marginBottom={1}>
			<Text dimColor>
				{message.model ?? 'assistant'}
			</Text>
			<Text>{message.content}</Text>
		</Box>
	)
}
