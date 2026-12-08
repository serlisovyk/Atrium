import { describe, expect, test } from 'vitest'
import { WORKSPACE } from '@features/workspaces/testing'
import { SHORTCUTS } from '../../constants'
import type { ShortcutId } from '../../types'
import { getShortcutVisibility } from './get-shortcut-visibility'

function visibility(id: ShortcutId, role?: 'owner' | 'admin' | 'member' | 'guest') {
  const shortcut = SHORTCUTS.find((item) => item.id === id)

  if (!shortcut) throw new Error(`No shortcut ${id}`)

  return getShortcutVisibility(shortcut, role && { ...WORKSPACE, role })
}

describe('getShortcutVisibility', () => {
  test.each(['owner', 'admin'] as const)('shows every key to a %s', (role) => {
    for (const { id } of SHORTCUTS) expect(visibility(id, role)).toBe('available')
  })

  test.each(['member', 'guest'] as const)(
    'hides the manager keys from a %s and shows the rest',
    (role) => {
      expect(visibility('goSettings', role)).toBe('hidden')
      expect(visibility('goLog', role)).toBe('hidden')
      expect(visibility('goOverview', role)).toBe('available')
      expect(visibility('goProjects', role)).toBe('available')
      expect(visibility('goMembers', role)).toBe('available')
      expect(visibility('toggleSidebar', role)).toBe('available')
      expect(visibility('openShortcuts', role)).toBe('available')
    },
  )

  test('mutes the workspace keys, hides the manager keys and keeps the interface keys outside a workspace', () => {
    expect(visibility('goOverview')).toBe('muted')
    expect(visibility('goProjects')).toBe('muted')
    expect(visibility('goMembers')).toBe('muted')
    expect(visibility('toggleSidebar')).toBe('available')
    expect(visibility('goSettings')).toBe('hidden')
    expect(visibility('goLog')).toBe('hidden')
    expect(visibility('openShortcuts')).toBe('available')
  })
})
