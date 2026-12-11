import { CalendarDays, FileText } from 'lucide-react'

export const MODULES = [
  { id: 'planner', labelKey: 'shell.nav.planner', icon: CalendarDays },
  { id: 'documents', labelKey: 'shell.nav.documents', icon: FileText },
] as const
