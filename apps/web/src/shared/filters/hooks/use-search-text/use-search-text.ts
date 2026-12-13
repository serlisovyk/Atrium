import { useEffect, useState } from 'react'
import { SEARCH_DEBOUNCE_MS } from '../../constants'

export function useSearchText(
  value: string | undefined,
  onCommit: (text: string | undefined) => void,
) {
  const [text, setText] = useState(value ?? '')

  const [syncedValue, setSyncedValue] = useState(value)

  if (value !== syncedValue) {
    setSyncedValue(value)
    setText(value ?? '')
  }

  const trimmedText = text.trim()

  useEffect(() => {
    if (trimmedText === (value ?? '')) return

    const timer = setTimeout(() => {
      onCommit(trimmedText || undefined)
    }, SEARCH_DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [trimmedText, value, onCommit])

  return { text, setText }
}
