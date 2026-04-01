import React from 'react'
import { Box, Text } from 'ink'
import type { LocalJSXCommand, CommandContext } from '../types/command.js'

export const modelCommand: LocalJSXCommand = {
	type: 'local-jsx',
	name: 'model',
	description: 'View or set the current model',
	argumentHint: '[model-name]',
	call(args: string, ctx: CommandContext, onDone: (result?: string) => void) {
		if (args.trim()) {
			const newModel = args.trim()
			ctx.setModel(newModel)
			const element = (
				<Box marginBottom={1}>
					<Text color="green">✓ Model set to: {newModel}</Text>
				</Box>
			)
			setTimeout(() => onDone(), 0)
			return element
		}

		const element = (
			<Box marginBottom={1}>
				<Text>
					Current model: <Text bold color="cyan">{ctx.model}</Text>
				</Text>
			</Box>
		)
		setTimeout(() => onDone(), 0)
		return element
	},
}
