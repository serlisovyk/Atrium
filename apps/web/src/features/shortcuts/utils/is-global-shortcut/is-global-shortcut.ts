import type { Shortcut } from '../../types'

export function isGlobalShortcut({ action }: Shortcut) {
  return action.kind === 'openSearch'
}
