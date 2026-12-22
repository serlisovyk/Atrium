import {
  Bell,
  CalendarClock,
  Keyboard,
  KeyRound,
  ScrollText,
  ShieldCheck,
  Star,
  UserRound,
  Users,
} from 'lucide-react'
import { ROUTES } from '@shared/config'

export const LINK_SELECTOR = 'a'

export const HEADER_FIT_ATTRIBUTE = 'data-fit'

export const HEADER_FIT_STEPS = [
  'labels',
  'brand',
  'names',
  'compact',
  'wrap',
] as const

export const SIDEBAR_CLOSING_ATTRIBUTE = 'data-closes-sidebar'

export const SIDEBAR_CLOSING_SELECTOR = `${LINK_SELECTOR}, [${SIDEBAR_CLOSING_ATTRIBUTE}]`

export const OPEN_STATE = 'open'

export const OPEN_DIALOG_SELECTOR = 'dialog[open]'

export const DESKTOP_QUERY = '(width >= 48rem)'

export const SIDEBAR_STORAGE_KEY = 'atrium.sidebar'

export const SIDEBAR_PROJECTS_LIMIT = 7

export const ACCOUNT_LINKS = [
  { to: ROUTES.ACCOUNT, labelKey: 'shell.nav.general', icon: UserRound },
  { to: ROUTES.SAVED, labelKey: 'shell.nav.saved', icon: Star },
  { to: ROUTES.ACCOUNT_SECURITY, labelKey: 'shell.nav.security', icon: ShieldCheck },
  {
    to: ROUTES.ACCOUNT_ACCESS_TOKENS,
    labelKey: 'shell.nav.accessTokens',
    icon: KeyRound,
  },
  { to: ROUTES.ACCOUNT_SHORTCUTS, labelKey: 'shell.nav.shortcuts', icon: Keyboard },
  {
    to: ROUTES.ACCOUNT_NOTIFICATIONS,
    labelKey: 'shell.nav.notifications',
    icon: Bell,
  },
] as const

export const ADMIN_LINKS = [
  { to: ROUTES.ADMIN_USERS, labelKey: 'shell.nav.adminUsers', icon: Users },
  { to: ROUTES.ADMIN_AUDIT, labelKey: 'shell.nav.adminAudit', icon: ScrollText },
  { to: ROUTES.ADMIN_JOBS, labelKey: 'shell.nav.adminJobs', icon: CalendarClock },
] as const
