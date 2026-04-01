import React from 'react'
import { Box, Text } from 'ink'
import type { SystemMessage as SystemMessageType } from '../types/message.js'

const LEVEL_COLORS: Record<string, string> = {
	info: 'cyan',
	warning: 'yellow',
	error: 'red',
}

interface Props {
	message: SystemMessageType
}

export function SystemMessage({ message }: Props) {
	return (
		<Box marginBottom={1}>
			<Text color={LEVEL_COLORS[message.level] ?? 'white'}>
				{message.level === 'error' ? '✗ ' : message.level === 'warning' ? '⚠ ' : 'ℹ '}
				{message.content}
			</Text>
		</Box>
	)
}
