import type { TimeEntry } from '@atrium/shared'

export interface TimeEntryTarget {
  projectId: string
  taskId: string
}

export interface TaskTimeEntryChangedPayload {
  projectId: string
  taskId: string
  entry: TimeEntry
}

export interface TaskTimeEntryDeletedPayload {
  projectId: string
  taskId: string
  entryId: string
}
