import {
  AlarmClockOff,
  AtSign,
  Bell,
  CalendarClock,
  MessageSquare,
  RefreshCw,
  UserRoundCheck,
  UserRoundPlus,
  UserRoundSearch,
  type LucideIcon,
} from 'lucide-react'
import type { NotificationTextType } from '../types'

export const NOTIFICATION_ICONS: Record<NotificationTextType, LucideIcon> = {
  task_assigned: UserRoundCheck,
  task_status_changed: RefreshCw,
  task_commented: MessageSquare,
  comment_mention: AtSign,
  task_due_soon: CalendarClock,
  task_overdue: AlarmClockOff,
  project_guest_added: UserRoundSearch,
  invite_accepted: UserRoundPlus,
}

export const DEFAULT_NOTIFICATION_ICON: LucideIcon = Bell
