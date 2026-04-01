import React from 'react'
import { Box, Text } from 'ink'
import type { UserMessage as UserMessageType } from '../types/message.js'

interface Props {
	message: UserMessageType
}

export function UserMessage({ message }: Props) {
	return (
		<Box flexDirection="column" marginBottom={1}>
			<Text bold color="blue">
				{'> '}
				{message.content}
			</Text>
		</Box>
	)
}
