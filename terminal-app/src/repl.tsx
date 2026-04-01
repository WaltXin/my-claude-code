import React, { useCallback, useState } from 'react'
import { Box } from 'ink'
import { useAppState } from './context/AppContext.js'
import { useMcp } from './context/McpContext.js'
import { MessageList } from './components/MessageList.js'
import { PromptInput } from './components/PromptInput.js'
import { parseSlashCommand } from './commands/parser.js'
import { findCommand, getCommands } from './commands/registry.js'
import { streamChat } from './llm/stream.js'
import type { ChatMessage } from './types/message.js'

export function REPL() {
	const {
		messages,
		setMessages,
		messagesRef,
		model,
		setModel,
		config,
		isLoading,
		setIsLoading,
		streamingText,
		setStreamingText,
		addSystemMessage,
		abortController,
	} = useAppState()

	const { connections, tools: mcpTools } = useMcp()
	const [commandJSX, setCommandJSX] = useState<React.ReactNode>(null)

	const handleSubmit = useCallback(
		async (input: string) => {
			// Check for slash command
			const parsed = parseSlashCommand(input)
			if (parsed) {
				const cmd = findCommand(parsed.commandName)
				if (!cmd) {
					addSystemMessage(`Unknown command: /${parsed.commandName}. Type /help for available commands.`, 'error')
					return
				}

				const ctx = {
					messages: messagesRef.current,
					setMessages,
					model,
					setModel,
					mcpConnections: connections,
					addSystemMessage,
				}

				if (cmd.type === 'local') {
					const result = await cmd.call(parsed.args, ctx)
					if (result.type === 'clear') {
						setMessages([])
						addSystemMessage('Conversation cleared.')
					} else if (result.type === 'text' && result.value) {
						addSystemMessage(result.value)
					}
					return
				}

				if (cmd.type === 'local-jsx') {
					const jsx = cmd.call(parsed.args, ctx, (result) => {
						setCommandJSX(null)
						if (result) addSystemMessage(result)
					})
					setCommandJSX(jsx)
					return
				}

				if (cmd.type === 'prompt') {
					// Prompt commands expand into a user message sent to LLM
					const prompt = await cmd.getPrompt(parsed.args)
					// Fall through to send as a user message
					input = prompt
				}
			}

			// Regular message — send to LLM
			const userMessage: ChatMessage = {
				role: 'user',
				content: input,
				timestamp: Date.now(),
			}
			setMessages((prev) => [...prev, userMessage])
			setIsLoading(true)
			setStreamingText('')

			const ac = new AbortController()
			abortController.current = ac

			try {
				const stream = streamChat({
					messages: [...messagesRef.current, userMessage],
					model,
					systemPrompt: config.systemPrompt,
					mcpTools,
					mcpConnections: connections,
					signal: ac.signal,
				})

				let fullContent = ''
				let lastToolCalls: any[] | undefined

				for await (const event of stream) {
					switch (event.type) {
						case 'text_delta':
							fullContent += event.text
							setStreamingText(fullContent)
							break

						case 'tool_calls':
							lastToolCalls = event.toolCalls
							// Show tool use messages
							for (const tc of event.toolCalls) {
								const toolName = tc.function.name.replace(/^mcp__[^_]+__/, '')
								setMessages((prev) => [
									...prev,
									{
										role: 'tool_use',
										toolCallId: tc.id,
										toolName,
										args: JSON.parse(tc.function.arguments || '{}'),
										timestamp: Date.now(),
									},
								])
							}
							break

						case 'tool_result':
							setMessages((prev) => [
								...prev,
								{
									role: 'tool_result',
									toolCallId: event.toolCallId,
									content: event.content,
									isError: event.isError,
									timestamp: Date.now(),
								},
							])
							// Reset streaming text for next LLM turn
							fullContent = ''
							setStreamingText('')
							break

						case 'done':
							setMessages((prev) => [
								...prev,
								{
									role: 'assistant',
									content: event.content,
									timestamp: Date.now(),
									model: event.model,
									toolCalls: event.toolCalls,
								},
							])
							break

						case 'error':
							addSystemMessage(event.message, 'error')
							break
					}
				}
			} catch (err: any) {
				if (err.name !== 'AbortError') {
					addSystemMessage(`Error: ${err.message}`, 'error')
				}
			} finally {
				setIsLoading(false)
				setStreamingText('')
				abortController.current = null
			}
		},
		[
			model,
			config.systemPrompt,
			mcpTools,
			connections,
			messagesRef,
			setMessages,
			setModel,
			addSystemMessage,
			setIsLoading,
			setStreamingText,
			abortController,
		],
	)

	const handleAbort = useCallback(() => {
		abortController.current?.abort()
	}, [abortController])

	return (
		<Box flexDirection="column" flexGrow={1}>
			<MessageList
				messages={messages}
				isLoading={isLoading}
				streamingText={streamingText}
				model={model}
			/>
			{commandJSX}
			<PromptInput
				onSubmit={handleSubmit}
				isLoading={isLoading}
				onAbort={handleAbort}
			/>
		</Box>
	)
}
