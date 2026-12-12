import type { TimeEntryDeletedEvent, TimeEntryEvent } from '@atrium/shared'

export type TaskTimeRoomEvent = TimeEntryEvent | TimeEntryDeletedEvent
