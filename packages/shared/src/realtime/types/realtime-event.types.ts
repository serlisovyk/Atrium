import type { z } from 'zod'
import type {
  accessRevokedEventSchema,
  labelDeletedEventSchema,
  labelEventSchema,
  notificationCreatedEventSchema,
  presenceUserSchema,
  projectDeletedEventSchema,
  projectPresenceEventSchema,
  projectEventSchema,
  projectResyncEventSchema,
  sessionEndedEventSchema,
  sprintDeletedEventSchema,
  sprintEventSchema,
  statusDeletedEventSchema,
  statusEventSchema,
  statusMovedEventSchema,
  taskDeletedEventSchema,
  taskChangedEventSchema,
  taskAttachmentEventSchema,
  taskAttachmentRemovedEventSchema,
  taskCommentDeletedEventSchema,
  taskCommentEventSchema,
  taskMovedEventSchema,
  taskTemplateDeletedEventSchema,
  taskTemplateEventSchema,
  timeEntryDeletedEventSchema,
  timeEntryEventSchema,
  timerStartedEventSchema,
  timerStoppedEventSchema,
  trashChangedEventSchema,
  workspaceEventSchema,
} from '@/realtime/schemas'

export type PresenceUser = z.infer<typeof presenceUserSchema>

export type ProjectPresenceEvent = z.infer<typeof projectPresenceEventSchema>

export type ProjectEvent = z.infer<typeof projectEventSchema>

export type ProjectDeletedEvent = z.infer<typeof projectDeletedEventSchema>

export type ProjectResyncEvent = z.infer<typeof projectResyncEventSchema>

export type StatusEvent = z.infer<typeof statusEventSchema>

export type StatusMovedEvent = z.infer<typeof statusMovedEventSchema>

export type StatusDeletedEvent = z.infer<typeof statusDeletedEventSchema>

export type TaskChangedEvent = z.infer<typeof taskChangedEventSchema>

export type TaskMovedEvent = z.infer<typeof taskMovedEventSchema>

export type TaskDeletedEvent = z.infer<typeof taskDeletedEventSchema>

export type TrashChangedEvent = z.infer<typeof trashChangedEventSchema>

export type WorkspaceEvent = z.infer<typeof workspaceEventSchema>

export type TaskAttachmentEvent = z.infer<typeof taskAttachmentEventSchema>

export type TaskAttachmentRemovedEvent = z.infer<
  typeof taskAttachmentRemovedEventSchema
>

export type TaskCommentEvent = z.infer<typeof taskCommentEventSchema>

export type TaskCommentDeletedEvent = z.infer<typeof taskCommentDeletedEventSchema>

export type LabelEvent = z.infer<typeof labelEventSchema>

export type LabelDeletedEvent = z.infer<typeof labelDeletedEventSchema>

export type TaskTemplateEvent = z.infer<typeof taskTemplateEventSchema>

export type TaskTemplateDeletedEvent = z.infer<typeof taskTemplateDeletedEventSchema>

export type NotificationCreatedEvent = z.infer<typeof notificationCreatedEventSchema>

export type AccessRevokedEvent = z.infer<typeof accessRevokedEventSchema>

export type SessionEndedEvent = z.infer<typeof sessionEndedEventSchema>

export type SprintEvent = z.infer<typeof sprintEventSchema>

export type SprintDeletedEvent = z.infer<typeof sprintDeletedEventSchema>

export type TimeEntryEvent = z.infer<typeof timeEntryEventSchema>

export type TimeEntryDeletedEvent = z.infer<typeof timeEntryDeletedEventSchema>

export type TimerStartedEvent = z.infer<typeof timerStartedEventSchema>

export type TimerStoppedEvent = z.infer<typeof timerStoppedEventSchema>
