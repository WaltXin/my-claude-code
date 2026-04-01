import React, { createContext, useContext, useState, useCallback, useRef } from 'react'
import type { ChatMessage } from '../types/message.js'
import type { AppConfig } from '../types/config.js'

interface AppState {
	messages: ChatMessage[]
	setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>
	messagesRef: React.MutableRefObject<ChatMessage[]>
	model: string
	setModel: (model: string) => void
	config: AppConfig
	isLoading: boolean
	setIsLoading: (loading: boolean) => void
	streamingText: string
	setStreamingText: (text: string) => void
	addSystemMessage: (content: string, level?: 'info' | 'warning' | 'error') => void
	abortController: React.MutableRefObject<AbortController | null>
}

const AppContext = createContext<AppState | null>(null)

export function useAppState(): AppState {
	const ctx = useContext(AppContext)
	if (!ctx) throw new Error('useAppState must be used within AppProvider')
	return ctx
}

interface AppProviderProps {
	config: AppConfig
	children: React.ReactNode
}

export function AppProvider({ config, children }: AppProviderProps) {
	const [messages, setMessagesRaw] = useState<ChatMessage[]>([])
	const messagesRef = useRef<ChatMessage[]>([])
	const [model, setModel] = useState(config.model)
	const [isLoading, setIsLoading] = useState(false)
	const [streamingText, setStreamingText] = useState('')
	const abortController = useRef<AbortController | null>(null)

	const setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>> = useCallback(
		(updater) => {
			setMessagesRaw((prev) => {
				const next = typeof updater === 'function' ? updater(prev) : updater
				messagesRef.current = next
				return next
			})
		},
		[],
	)

	const addSystemMessage = useCallback(
		(content: string, level: 'info' | 'warning' | 'error' = 'info') => {
			setMessages((prev) => [
				...prev,
				{ role: 'system', content, level, timestamp: Date.now() },
			])
		},
		[setMessages],
	)

	return (
		<AppContext.Provider
			value={{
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
			}}
		>
			{children}
		</AppContext.Provider>
	)
}
