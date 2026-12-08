import { describe, expect, test } from 'vitest'
import { SHORTCUTS } from '../../constants'
import { getShortcutNoteKey } from './get-shortcut-note-key'

function noteOf(id: string) {
  const shortcut = SHORTCUTS.find((item) => item.id === id)

  if (!shortcut) throw new Error(`No shortcut ${id}`)

  return getShortcutNoteKey(shortcut)
}

describe('getShortcutNoteKey', () => {
  test('asks for a project page for the new task key', () => {
    expect(noteOf('newTask')).toBe('shortcuts.projectOnly')
  })

  test('asks for a workspace for the navigation keys', () => {
    expect(noteOf('goOverview')).toBe('shortcuts.workspaceOnly')
    expect(noteOf('goProjects')).toBe('shortcuts.workspaceOnly')
  })
})
