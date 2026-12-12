import type { KeyboardEvent } from 'react'

export function isSendShortcut(event: KeyboardEvent) {
  const isModified = event.ctrlKey || event.metaKey

  return (
    event.key === 'Enter' &&
    isModified &&
    (event.target instanceof HTMLTextAreaElement ||
      event.target instanceof HTMLInputElement)
  )
}
