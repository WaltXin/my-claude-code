import React, { useState, useCallback } from 'react'
import { Box, Text, useInput } from 'ink'

interface Props {
	onSubmit: (value: string) => void
	isLoading: boolean
	onAbort: () => void
}

export function PromptInput({ onSubmit, isLoading, onAbort }: Props) {
	const [value, setValue] = useState('')
	const [history, setHistory] = useState<string[]>([])
	const [historyIndex, setHistoryIndex] = useState(-1)

	useInput((input, key) => {
		if (isLoading) {
			// Ctrl+C cancels the current request
			if (input === 'c' && key.ctrl) {
				onAbort()
			}
			return
		}

		if (key.ctrl && input === 'c') {
			// Exit on Ctrl+C when not loading
			process.exit(0)
		}

		if (key.ctrl && input === 'd') {
			process.exit(0)
		}

		if (key.return) {
			const trimmed = value.trim()
			if (trimmed) {
				setHistory((prev) => [...prev, trimmed])
				setHistoryIndex(-1)
				onSubmit(trimmed)
			}
			setValue('')
			return
		}

		if (key.backspace || key.delete) {
			setValue((v) => v.slice(0, -1))
			return
		}

		// History navigation
		if (key.upArrow) {
			const newIndex = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1)
			if (history[newIndex] !== undefined) {
				setHistoryIndex(newIndex)
				setValue(history[newIndex])
			}
			return
		}

		if (key.downArrow) {
			if (historyIndex === -1) return
			const newIndex = historyIndex + 1
			if (newIndex >= history.length) {
				setHistoryIndex(-1)
				setValue('')
			} else {
				setHistoryIndex(newIndex)
				setValue(history[newIndex])
			}
			return
		}

		// Regular character input
		if (input && !key.ctrl && !key.meta) {
			setValue((v) => v + input)
		}
	})

	if (isLoading) {
		return (
			<Box>
				<Text dimColor>Press Ctrl+C to cancel</Text>
			</Box>
		)
	}

	return (
		<Box>
			<Text bold color="green">{'> '}</Text>
			<Text>{value}</Text>
			<Text color="gray">█</Text>
		</Box>
	)
}
