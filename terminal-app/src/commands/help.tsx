import React from 'react'
import { Box, Text } from 'ink'
import type { Command, LocalJSXCommand, CommandContext } from '../types/command.js'

export function createHelpCommand(getCommands: () => Command[]): LocalJSXCommand {
	return {
		type: 'local-jsx',
		name: 'help',
		description: 'Show available commands',
		aliases: ['?'],
		call(_args: string, _ctx: CommandContext, onDone: (result?: string) => void) {
			const commands = getCommands().filter((c) => !c.isHidden)

			const element = (
				<Box flexDirection="column" marginBottom={1}>
					<Text bold color="cyan">Available commands:</Text>
					{commands.map((cmd) => (
						<Box key={cmd.name}>
							<Text color="green">  /{cmd.name}</Text>
							{cmd.argumentHint ? <Text dimColor> {cmd.argumentHint}</Text> : null}
							<Text> — {cmd.description}</Text>
						</Box>
					))}
				</Box>
			)

			// Call onDone after render
			setTimeout(() => onDone(), 0)
			return element
		},
	}
}
