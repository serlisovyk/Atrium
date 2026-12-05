import { ScrollText } from 'lucide-react'

export const LINK_SELECTOR = 'a'

export const OPEN_STATE = 'open'

export const DESKTOP_QUERY = '(width >= 48rem)'

export const MANAGER_ITEMS = [
  { id: 'log', labelKey: 'shell.nav.log', icon: ScrollText },
] as const
