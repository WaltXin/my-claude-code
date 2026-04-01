export interface AppConfig {
	apiKey: string
	baseUrl: string
	model: string
	systemPrompt?: string
}

export type McpServerConfig = McpStdioConfig | McpHttpConfig | McpSseConfig

export interface McpStdioConfig {
	type?: 'stdio'
	command: string
	args?: string[]
	env?: Record<string, string>
}

export interface McpHttpConfig {
	type: 'http'
	url: string
	headers?: Record<string, string>
}

export interface McpSseConfig {
	type: 'sse'
	url: string
	headers?: Record<string, string>
}

export interface McpJsonConfig {
	mcpServers: Record<string, McpServerConfig>
}
