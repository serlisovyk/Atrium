import type { ParseKeys } from 'i18next'
import type { ROUTES } from '@shared/config'

export type ShortcutId =
  | 'goOverview'
  | 'goMyTasks'
  | 'goProjects'
  | 'goMembers'
  | 'goSettings'
  | 'goLog'
  | 'newTask'
  | 'toggleSidebar'
  | 'openSearch'
  | 'openShortcuts'

export type ShortcutRoute =
  | typeof ROUTES.WORKSPACE
  | typeof ROUTES.MY_TASKS
  | typeof ROUTES.PROJECTS
  | typeof ROUTES.MEMBERS
  | typeof ROUTES.SETTINGS
  | typeof ROUTES.LOG

export type ShortcutGroup = 'navigation' | 'tasks' | 'interface'

export type ShortcutLabelKey = Extract<
  ParseKeys,
  `shell.nav.${string}` | `shortcuts.actions.${string}`
>

export type ShortcutStep =
  { code: string; withMod?: boolean } | { key: string; code: string }

export type ShortcutAction =
  | { kind: 'navigate'; route: ShortcutRoute; isManagerOnly: boolean }
  | { kind: 'newTask' }
  | { kind: 'toggleSidebar' }
  | { kind: 'openSearch' }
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
