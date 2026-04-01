export interface ParsedCommand {
	commandName: string
	args: string
}

/**
 * Parse a slash command from user input.
 * Returns null if the input is not a slash command.
 */
export function parseSlashCommand(input: string): ParsedCommand | null {
	const trimmed = input.trim()
	if (!trimmed.startsWith('/')) return null

	const spaceIndex = trimmed.indexOf(' ')
	if (spaceIndex === -1) {
		return { commandName: trimmed.slice(1), args: '' }
	}

	return {
		commandName: trimmed.slice(1, spaceIndex),
		args: trimmed.slice(spaceIndex + 1).trim(),
	}
}
