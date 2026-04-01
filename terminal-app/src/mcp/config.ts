import { readFile } from 'fs/promises'
import { join } from 'path'
import { existsSync } from 'fs'
import { homedir } from 'os'
import type { McpServerConfig } from '../types/config.js'

/**
 * Load MCP server configs from .mcp.json (cwd) and ~/.terminal-chat/settings.json.
 * Uses the same format as Claude Code.
 */
export async function loadMcpConfig(): Promise<Record<string, McpServerConfig>> {
	const merged: Record<string, McpServerConfig> = {}

	// Load from current directory
	const localPath = join(process.cwd(), '.mcp.json')
	if (existsSync(localPath)) {
		try {
			const raw = await readFile(localPath, 'utf-8')
			const parsed = JSON.parse(raw)
			if (parsed.mcpServers) {
				Object.assign(merged, parsed.mcpServers)
			}
		} catch {
			// Invalid JSON — skip
		}
	}

	// Load from user home
	const globalPath = join(homedir(), '.terminal-chat', 'settings.json')
	if (existsSync(globalPath)) {
		try {
			const raw = await readFile(globalPath, 'utf-8')
			const parsed = JSON.parse(raw)
			if (parsed.mcpServers) {
				// Local config takes priority — don't overwrite
				for (const [name, config] of Object.entries(parsed.mcpServers)) {
					if (!merged[name]) {
						merged[name] = config as McpServerConfig
					}
				}
			}
		} catch {
			// Invalid JSON — skip
		}
	}

	return merged
}
