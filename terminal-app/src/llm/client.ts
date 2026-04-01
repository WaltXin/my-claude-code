import OpenAI from 'openai'
import type { AppConfig } from '../types/config.js'

let _client: OpenAI | null = null

export function createClient(config: AppConfig): OpenAI {
	_client = new OpenAI({
		apiKey: config.apiKey,
		baseURL: config.baseUrl,
	})
	return _client
}

export function getClient(): OpenAI {
	if (!_client) throw new Error('OpenAI client not initialized. Call createClient first.')
	return _client
}
