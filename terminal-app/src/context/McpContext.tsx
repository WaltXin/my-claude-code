import React, { createContext, useContext, useState, useEffect } from 'react'
import type { McpConnection, McpTool } from '../mcp/types.js'
import type { McpServerConfig } from '../types/config.js'
import { connectToServer, fetchTools, fetchPrompts } from '../mcp/client.js'
import { loadMcpConfig } from '../mcp/config.js'

interface McpState {
	connections: McpConnection[]
	tools: McpTool[]
	isConnecting: boolean
	reconnect: (serverName?: string) => Promise<void>
}

const McpContext = createContext<McpState>({
	connections: [],
	tools: [],
	isConnecting: false,
	reconnect: async () => {},
})

export function useMcp(): McpState {
	return useContext(McpContext)
}

export function McpProvider({ children }: { children: React.ReactNode }) {
	const [connections, setConnections] = useState<McpConnection[]>([])
	const [tools, setTools] = useState<McpTool[]>([])
	const [isConnecting, setIsConnecting] = useState(false)

	const connectAll = async () => {
		setIsConnecting(true)
		try {
			const config = await loadMcpConfig()
			const entries = Object.entries(config)
			const conns: McpConnection[] = []
			const allTools: McpTool[] = []

			for (const [name, serverConfig] of entries) {
				try {
					const conn = await connectToServer(name, serverConfig)
					const serverTools = await fetchTools(conn)
					const prompts = await fetchPrompts(conn)
					conn.tools = serverTools
					conn.prompts = prompts
					conns.push(conn)
					allTools.push(...serverTools)
				} catch (err) {
					conns.push({
						name,
						client: null as any,
						status: 'failed',
						error: err instanceof Error ? err.message : String(err),
						tools: [],
						prompts: [],
						cleanup: async () => {},
					})
				}
			}

			setConnections(conns)
			setTools(allTools)
		} catch {
			// No .mcp.json or invalid config — that's fine
		} finally {
			setIsConnecting(false)
		}
	}

	const reconnect = async (serverName?: string) => {
		if (serverName) {
			// Reconnect a specific server
			const existing = connections.find((c) => c.name === serverName)
			if (existing?.cleanup) await existing.cleanup()

			const config = await loadMcpConfig()
			const serverConfig = config[serverName]
			if (!serverConfig) return

			try {
				const conn = await connectToServer(serverName, serverConfig)
				const serverTools = await fetchTools(conn)
				const prompts = await fetchPrompts(conn)
				conn.tools = serverTools
				conn.prompts = prompts

				setConnections((prev) =>
					prev.map((c) => (c.name === serverName ? conn : c)),
				)
				setTools((prev) => [
					...prev.filter((t) => t.serverName !== serverName),
					...serverTools,
				])
			} catch (err) {
				setConnections((prev) =>
					prev.map((c) =>
						c.name === serverName
							? {
									...c,
									status: 'failed' as const,
									error: err instanceof Error ? err.message : String(err),
								}
							: c,
					),
				)
			}
		} else {
			// Reconnect all
			for (const conn of connections) {
				if (conn.cleanup) await conn.cleanup()
			}
			await connectAll()
		}
	}

	useEffect(() => {
		connectAll()
		return () => {
			connections.forEach((c) => c.cleanup?.())
		}
	}, [])

	return (
		<McpContext.Provider value={{ connections, tools, isConnecting, reconnect }}>
			{children}
		</McpContext.Provider>
	)
}
