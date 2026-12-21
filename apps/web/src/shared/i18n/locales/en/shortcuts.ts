import type { LocaleShape } from '../../types'
import type { shortcuts as ukShortcuts } from '../uk/shortcuts'

export const shortcuts = {
  title: 'Keyboard shortcuts',
  workspaceOnly: 'In a workspace',
  projectOnly: 'On a project page',
  groups: {
    navigation: 'Navigation',
    tasks: 'Tasks',
    interface: 'Interface',
  },
  actions: {
    newTask: 'New task',
    toggleSidebar: 'Collapse or expand the sidebar',
    openSearch: 'Search',
    openShortcuts: 'Show the keyboard shortcuts',
  },
} as const satisfies LocaleShape<typeof ukShortcuts>
