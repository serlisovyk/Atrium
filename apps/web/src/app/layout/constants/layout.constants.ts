import { ScrollText, Settings } from 'lucide-react'
import { WORKSPACE_ROLE, type WorkspaceRole } from '@atrium/shared'

export const LINK_SELECTOR = 'a'

export const OPEN_STATE = 'open'

export const DESKTOP_QUERY = '(width >= 48rem)'

export const MANAGER_ROLES: readonly WorkspaceRole[] = [
  WORKSPACE_ROLE.OWNER,
  WORKSPACE_ROLE.ADMIN,
]

export const MANAGER_ITEMS = [
  { id: 'settings', labelKey: 'shell.nav.settings', icon: Settings },
  { id: 'log', labelKey: 'shell.nav.log', icon: ScrollText },
] as const
