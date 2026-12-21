import type { LocaleShape } from '../../types'
import type { commands as ukCommands } from '../uk/commands'

export const commands = {
  newTask: { title: 'Create task', keywords: 'new add task create' },
  goProject: { title: 'Go to project…', keywords: 'project open go' },
  goWorkspace: { title: 'Go to workspace…', keywords: 'workspace switch go' },
  myTasks: { title: 'My tasks', keywords: 'mine assigned tasks' },
  workspaceSettings: {
    title: 'Workspace settings',
    keywords: 'settings options workspace',
  },
  account: { title: 'Account', keywords: 'profile password security' },
  theme: { title: 'Change theme', keywords: 'theme dark light appearance' },
  language: { title: 'Change language', keywords: 'language english ukrainian' },
  signOut: { title: 'Log out', keywords: 'logout sign out exit' },
} as const satisfies LocaleShape<typeof ukCommands>
