import type { TimeEntry } from '@atrium/shared'
import type { TaskTimeProps } from './task-time.types'

export interface TimeEntryRowProps extends TaskTimeProps {
  entry: TimeEntry
}
