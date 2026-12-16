import { ROUTES } from '@shared/config'
import type { Shortcut, ShortcutGroup } from '../types'

export const SEQUENCE_TIMEOUT_MS = 1000

export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
  'navigation',
  'tasks',
  'interface',
]

export const SHORTCUTS: readonly Shortcut[] = [
  {
    id: 'goOverview',
    steps: [{ code: 'KeyG' }, { code: 'KeyO' }],
    labelKey: 'shell.nav.overview',
    group: 'navigation',
    action: { kind: 'navigate', route: ROUTES.WORKSPACE, isManagerOnly: false },
  },
  {
    id: 'goMyTasks',
    steps: [{ code: 'KeyG' }, { code: 'KeyM' }],
    labelKey: 'shell.nav.myTasks',
    group: 'navigation',
    action: {
      kind: 'navigate',
      route: ROUTES.MY_TASKS,
      isManagerOnly: false,
    },
  },
  {
    id: 'goProjects',
    steps: [{ code: 'KeyG' }, { code: 'KeyP' }],
    labelKey: 'shell.nav.projects',
    group: 'navigation',
    action: {
      kind: 'navigate',
      route: ROUTES.PROJECTS,
      isManagerOnly: false,
    },
  },
  {
    id: 'goMembers',
    steps: [{ code: 'KeyG' }, { code: 'KeyU' }],
    labelKey: 'shell.nav.members',
    group: 'navigation',
    action: {
      kind: 'navigate',
      route: ROUTES.MEMBERS,
      isManagerOnly: false,
    },
  },
  {
    id: 'goSettings',
    steps: [{ code: 'KeyG' }, { code: 'KeyS' }],
    labelKey: 'shell.nav.settings',
    group: 'navigation',
    action: {
      kind: 'navigate',
      route: ROUTES.SETTINGS,
      isManagerOnly: true,
    },
  },
  {
    id: 'goLog',
    steps: [{ code: 'KeyG' }, { code: 'KeyL' }],
    labelKey: 'shell.nav.log',
    group: 'navigation',
    action: {
      kind: 'navigate',
      route: ROUTES.LOG,
      isManagerOnly: true,
    },
  },
  {
    id: 'newTask',
    steps: [{ code: 'KeyC' }],
    labelKey: 'shortcuts.actions.newTask',
    group: 'tasks',
    action: { kind: 'newTask' },
  },
  {
    id: 'toggleSidebar',
    steps: [{ code: 'KeyB', withMod: true }],
    labelKey: 'shortcuts.actions.toggleSidebar',
    group: 'interface',
    action: { kind: 'toggleSidebar' },
  },
  {
    id: 'openSearch',
    steps: [{ code: 'KeyK', withMod: true }],
    labelKey: 'shortcuts.actions.openSearch',
    group: 'interface',
    action: { kind: 'openSearch' },
  },
  {
    id: 'openShortcuts',
    steps: [{ key: '?', code: 'Slash' }],
    labelKey: 'shortcuts.actions.openShortcuts',
    group: 'interface',
    action: { kind: 'openShortcuts' },
  },
]
