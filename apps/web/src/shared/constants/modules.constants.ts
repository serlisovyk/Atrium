import { CalendarDays, FileText, MessageSquare } from 'lucide-react'

export const MODULES = [
  { id: 'planner', labelKey: 'shell.nav.planner', icon: CalendarDays },
  { id: 'documents', labelKey: 'shell.nav.documents', icon: FileText },
  { id: 'chat', labelKey: 'shell.nav.chat', icon: MessageSquare },
] as const
