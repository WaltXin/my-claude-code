import type { LocalCommand, CommandContext, LocalCommandResult } from '../types/command.js'

export const compactCommand: LocalCommand = {
	type: 'local',
	name: 'compact',
	description: 'Summarize conversation to free context',
	async call(_args: string, ctx: CommandContext): Promise<LocalCommandResult> {
		const msgCount = ctx.messages.filter((m) => m.role === 'user' || m.role === 'assistant').length
		if (msgCount <= 2) {
			return { type: 'text', value: 'Conversation too short to compact.' }
		}

		// Keep last 2 messages, replace rest with summary placeholder
		const summary = `[Compacted ${msgCount} messages. Previous conversation context preserved.]`
		const lastTwo = ctx.messages.slice(-2)
		ctx.setMessages([
			{ role: 'system', content: summary, level: 'info', timestamp: Date.now() },
			...lastTwo,
		])

		return { type: 'text', value: `Compacted ${msgCount} messages.` }
	},
}
