import React from 'react'
import { Box, Text } from 'ink'
import type { LocalJSXCommand, CommandContext } from '../types/command.js'
import type { McpConnection } from '../mcp/types.js'

export function createMcpCommand(
	getConnections: () => McpConnection[],
	reconnect: (name?: string) => Promise<void>,
): LocalJSXCommand {
	return {
		type: 'local-jsx',
		name: 'mcp',
		description: 'Manage MCP servers',
		argumentHint: '[status|reconnect <name>]',
		call(args: string, _ctx: CommandContext, onDone: (result?: string) => void) {
			const parts = args.trim().split(/\s+/)
			const subcommand = parts[0] || 'status'
			const connections = getConnections()

			if (subcommand === 'reconnect') {
				const serverName = parts[1]
				reconnect(serverName).then(() => onDone())

				return (
					<Box marginBottom={1}>
						<Text color="cyan">
							Reconnecting{serverName ? ` to ${serverName}` : ' all MCP servers'}...
						</Text>
					</Box>
				)
			}

			// Default: status
			if (connections.length === 0) {
				setTimeout(() => onDone(), 0)
				return (
					<Box marginBottom={1}>
						<Text dimColor>
							No MCP servers configured. Add servers to .mcp.json
						</Text>
					</Box>
				)
			}

			const element = (
				<Box flexDirection="column" marginBottom={1}>
					<Text bold color="cyan">MCP Servers:</Text>
					{connections.map((conn) => (
						<Box key={conn.name} flexDirection="column" marginLeft={2}>
							<Box>
								<Text color={conn.status === 'connected' ? 'green' : 'red'}>
									{conn.status === 'connected' ? '●' : '○'}{' '}
								</Text>
								<Text bold>{conn.name}</Text>
								<Text dimColor> ({conn.status})</Text>
							</Box>
							{conn.status === 'connected' && conn.tools.length > 0 && (
								<Box marginLeft={4}>
									<Text dimColor>
										Tools: {conn.tools.map((t) => t.name).join(', ')}
									</Text>
								</Box>
							)}
							{conn.status === 'connected' && conn.prompts.length > 0 && (
								<Box marginLeft={4}>
									<Text dimColor>
										Prompts: {conn.prompts.map((p) => p.name).join(', ')}
									</Text>
								</Box>
							)}
							{conn.error && (
								<Box marginLeft={4}>
									<Text color="red">
										Error: {conn.error}
									</Text>
								</Box>
							)}
						</Box>
					))}
				</Box>
			)

			setTimeout(() => onDone(), 0)
			return element
		},
	}
}
