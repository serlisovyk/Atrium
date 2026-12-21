import type { LocaleShape } from '../../types'
import type { shell as ukShell } from '../uk/shell'

export const shell = {
  nav: {
    overview: 'Overview',
    myTasks: 'My tasks',
    projects: 'Projects',
    planner: 'Planner',
    documents: 'Documents',
    members: 'Members',
    settings: 'Settings',
    log: 'Audit log',
    general: 'General',
    saved: 'Saved',
    security: 'Security',
    accessTokens: 'Access tokens',
    shortcuts: 'Keyboard shortcuts',
    notifications: 'Notifications',
    adminUsers: 'Users',
    adminAudit: 'Account log',
    adminJobs: 'Background jobs',
  },
  sidebar: {
    collapse: 'Collapse sidebar',
    expand: 'Expand sidebar',
  },
  projects: {
    collapse: 'Collapse projects',
    expand: 'Expand projects',
    showAll: 'Show all ({{count}})',
    favourites: 'Favourites',
  },
  soon: 'soon',
  menu: 'Menu',
  close: 'Close',
  offline: 'No connection',
  sessionEnded: 'Session ended',
  skipToContent: 'Skip to content',
} as const satisfies LocaleShape<typeof ukShell>
