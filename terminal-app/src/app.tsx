import React, { useEffect } from 'react'
import { Box, Text } from 'ink'
import { AppProvider } from './context/AppContext.js'
import { McpProvider, useMcp } from './context/McpContext.js'
import { REPL } from './repl.js'
import { initCommands, registerMcpPromptCommands } from './commands/registry.js'
import type { AppConfig } from './types/config.js'

interface AppProps {
	config: AppConfig
}

function McpCommandSync() {
	const { connections, reconnect } = useMcp()

	useEffect(() => {
		// Re-init commands with live MCP connections
		initCommands({
			getConnections: () => connections,
			reconnect,
		})

		// Register MCP prompts as slash commands whenever connections change
		const allPrompts = connections
			.filter((c) => c.status === 'connected')
			.flatMap((c) => c.prompts)

		if (allPrompts.length > 0) {
			registerMcpPromptCommands(allPrompts, async (serverName, promptName, args) => {
				const conn = connections.find(
					(c) => c.name === serverName && c.status === 'connected',
				)
				if (!conn) return `MCP server ${serverName} not connected`

				const result = await conn.client.getPrompt({ name: promptName, arguments: args })
				return result.messages
					.map((m: any) =>
						typeof m.content === 'string'
							? m.content
							: m.content?.text ?? JSON.stringify(m.content),
					)
					.join('\n')
			})
		}
	}, [connections, reconnect])

	return null
}

export function App({ config }: AppProps) {
	return (
		<AppProvider config={config}>
			<McpProvider>
				<McpCommandSync />
				<Box flexDirection="column" flexGrow={1}>
					<Box marginBottom={1}>
						<Text bold color="cyan">Terminal Chat</Text>
						<Text dimColor> — model: {config.model} | type /help for commands</Text>
					</Box>
					<REPL />
				</Box>
			</McpProvider>
		</AppProvider>
	)
}
