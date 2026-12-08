import type { ParseKeys } from 'i18next'
import type { SidebarLinkProps } from '@app/types'

export type ShortcutId =
  | 'goOverview'
  | 'goProjects'
  | 'goMembers'
  | 'goSettings'
  | 'goLog'
  | 'toggleSidebar'
  | 'openShortcuts'

export type ShortcutGroup = 'navigation' | 'interface'

export type ShortcutLabelKey = Extract<
  ParseKeys,
  `shell.nav.${string}` | `shortcuts.actions.${string}`
>

export type ShortcutStep =
  { code: string; withMod?: boolean } | { key: string; code: string }

export type ShortcutAction =
  | { kind: 'navigate'; route: SidebarLinkProps['to']; isManagerOnly: boolean }
  | { kind: 'toggleSidebar' }
  | { kind: 'openShortcuts' }

export type ShortcutVisibility = 'available' | 'muted' | 'hidden'

export interface Shortcut {
  id: ShortcutId
  steps: readonly ShortcutStep[]
  labelKey: ShortcutLabelKey
  group: ShortcutGroup
  action: ShortcutAction
}

export interface ListedShortcut {
  shortcut: Shortcut
  isMuted: boolean
}
