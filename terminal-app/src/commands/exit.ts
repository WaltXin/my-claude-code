import type { LocalCommand, CommandContext, LocalCommandResult } from '../types/command.js'

export const exitCommand: LocalCommand = {
	type: 'local',
	name: 'exit',
	description: 'Exit the chat',
	aliases: ['quit', 'q'],
	async call(_args: string, _ctx: CommandContext): Promise<LocalCommandResult> {
		process.exit(0)
	},
}
