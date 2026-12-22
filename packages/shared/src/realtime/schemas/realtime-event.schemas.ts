import { z } from 'zod'
import { labelSchema } from '@/labels/schemas'
import { notificationTypeSchema } from '@/notifications/schemas'
import { SOCKET_DISCONNECT_REASON } from '@/realtime/constants'
import { projectSchema } from '@/projects/schemas'
import { sprintSchema } from '@/sprints/schemas'
import { statusSchema } from '@/statuses/schemas'
import { taskTemplateSchema } from '@/task-templates/schemas'
import { taskAttachmentSchema, taskCommentSchema, taskSchema } from '@/tasks/schemas'
import { userSchema } from '@/users/schemas'
import { timeEntrySchema } from '@/time-entries/schemas'
import { timerSchema } from '@/timers/schemas'
import { workspaceSchema } from '@/workspaces/schemas'

const idSchema = z.uuid()

export const tabIdSchema = z.uuid()

const originSchema = { originId: tabIdSchema.nullable() }

export const workspaceEventSchema = z.object({
  ...originSchema,
  workspace: workspaceSchema.omit({ role: true }),
})

export const projectEventSchema = z.object({
  ...originSchema,
  project: projectSchema,
})

export const projectDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
})

export const projectResyncEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
})

export const presenceUserSchema = z.object({
  id: idSchema,
  name: z.string(),
  avatarUrl: userSchema.shape.avatarUrl,
})

export const projectPresenceEventSchema = z.object({
  projectId: idSchema,
  users: z.array(presenceUserSchema),
})

export const statusEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  status: statusSchema,
})

export const statusMovedEventSchema = statusEventSchema.extend({
  afterId: idSchema.nullable(),
})

export const statusDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  statusId: idSchema,
  moveTo: idSchema.nullable(),
})

export const taskChangedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  task: taskSchema,
})

export const taskMovedEventSchema = taskChangedEventSchema.extend({
  beforeId: idSchema.nullable(),
  afterId: idSchema.nullable(),
})

export const taskDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  taskId: idSchema,
  subtaskIds: z.array(idSchema),
})

export const trashChangedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
})

export const taskCommentEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  taskId: idSchema,
  comment: taskCommentSchema,
})

export const taskCommentDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  taskId: idSchema,
  commentId: idSchema,
})

export const taskAttachmentEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  taskId: idSchema,
  attachment: taskAttachmentSchema,
})

export const taskAttachmentRemovedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  taskId: idSchema,
  attachmentId: idSchema,
})

export const timeEntryEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  taskId: idSchema,
  entry: timeEntrySchema,
})

export const timeEntryDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  taskId: idSchema,
  entryId: idSchema,
})

export const timerStartedEventSchema = z.object({ timer: timerSchema })

export const timerStoppedEventSchema = z.object({
  taskId: idSchema,
  entry: timeEntrySchema.nullable(),
})

export const accessRevokedEventSchema = z.object({
  workspaceId: idSchema,
  projectId: idSchema.nullable(),
})

export const notificationCreatedEventSchema = z.object({
  id: idSchema,
  type: notificationTypeSchema,
})

export const labelEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  label: labelSchema,
})

export const labelDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  labelId: idSchema,
})

export const taskTemplateEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  template: taskTemplateSchema,
})

export const taskTemplateDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  templateId: idSchema,
})

export const sprintEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  sprint: sprintSchema,
})

export const sprintDeletedEventSchema = z.object({
  ...originSchema,
  projectId: idSchema,
  sprintId: idSchema,
})

export const sessionEndedEventSchema = z.object({
  reason: z.enum([
    SOCKET_DISCONNECT_REASON.TOKEN_EXPIRED,
    SOCKET_DISCONNECT_REASON.SESSION_REVOKED,
  ]),
})
