import type { Command } from '../types/command.js'
import { clearCommand } from './clear.js'
import { modelCommand } from './model.js'
import { compactCommand } from './compact.js'
import { exitCommand } from './exit.js'
import { createHelpCommand } from './help.js'
import { createMcpCommand } from './mcp.js'
import type { McpConnection, McpPrompt } from '../mcp/types.js'

let _commands: Command[] = []

/**
 * Initialize the command registry with dynamic dependencies.
 */
export function initCommands(deps: {
	getConnections: () => McpConnection[]
	reconnect: (name?: string) => Promise<void>
}) {
	const builtIn: Command[] = [
		clearCommand,
		modelCommand,
		compactCommand,
		exitCommand,
		createMcpCommand(deps.getConnections, deps.reconnect),
	]

	// Help command needs access to all commands, so it's created last
	const helpCommand = createHelpCommand(() => _commands)
	_commands = [helpCommand, ...builtIn]
}

/**
 * Add MCP prompts as slash commands.
 */
export function registerMcpPromptCommands(
	prompts: McpPrompt[],
	getPrompt: (serverName: string, promptName: string, args: Record<string, string>) => Promise<string>,
) {
	// Remove old MCP prompt commands
	_commands = _commands.filter((c) => !c.name.startsWith('mcp__'))

	for (const prompt of prompts) {
		const name = `mcp__${prompt.serverName}__${prompt.name}`
		_commands.push({
			type: 'prompt',
			name,
			description: prompt.description ?? `MCP prompt from ${prompt.serverName}`,
			async getPrompt(args: string) {
				const argValues = args.split(/\s+/)
				const argMap: Record<string, string> = {}
				prompt.arguments?.forEach((a, i) => {
					if (argValues[i]) argMap[a.name] = argValues[i]
				})
				return getPrompt(prompt.serverName, prompt.name, argMap)
			},
		})
	}
}

/**
 * Get all registered commands.
 */
export function getCommands(): Command[] {
	return _commands
}

/**
 * Find a command by name or alias.
 */
export function findCommand(name: string): Command | undefined {
	return _commands.find(
		(cmd) => cmd.name === name || cmd.aliases?.includes(name),
	)
}
