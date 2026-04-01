import type { LocalCommand, CommandContext, LocalCommandResult } from '../types/command.js'

export const clearCommand: LocalCommand = {
	type: 'local',
	name: 'clear',
	description: 'Clear conversation history',
	aliases: ['reset', 'new'],
	async call(_args: string, _ctx: CommandContext): Promise<LocalCommandResult> {
		return { type: 'clear' }
	},
}
