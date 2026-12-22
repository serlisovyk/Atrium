import { z } from 'zod'
import { userSchema } from '@/users/schemas'
import { labelSchema } from '@/labels/schemas'
import { statusCategorySchema, statusSchema } from '@/statuses/schemas'
import {
  TASK_EVENT_TYPE,
  TASK_FEED_CURSOR_SEPARATOR,
  TASK_FEED_ITEM_KIND,
  TASK_FEED_LIMIT_DEFAULT,
  TASK_FEED_LIMIT_MAX,
} from '../constants'
import {
  changeOf,
  createdChangeSchema,
  linkEventSchema,
  plainChangeSchemas,
} from './task-event.schemas'

export const taskFeedCursorSchema = z.templateLiteral([
  z.iso.datetime(),
  TASK_FEED_CURSOR_SEPARATOR,
  z.uuid(),
])

export const taskFeedQuerySchema = z.object({
  cursor: taskFeedCursorSchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(TASK_FEED_LIMIT_MAX)
    .default(TASK_FEED_LIMIT_DEFAULT),
})

export const taskFeedUserSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  avatarUrl: userSchema.shape.avatarUrl,
})

const taskFeedLinkSchema = linkEventSchema.extend({
  task: z.object({ key: z.string(), title: z.string() }).nullable(),
})

const taskFeedEventChangeSchema = z.discriminatedUnion('type', [
  createdChangeSchema,
  changeOf(
    TASK_EVENT_TYPE.STATUS_CHANGED,
    z.object({
      category: statusCategorySchema,
      status: statusSchema.nullable(),
    }),
  ),
  changeOf(
    TASK_EVENT_TYPE.ASSIGNEE_CHANGED,
    z.object({
      assigneeId: z.uuid().nullable(),
      assignee: taskFeedUserSchema.nullable(),
    }),
  ),
  changeOf(
    TASK_EVENT_TYPE.LABELS_CHANGED,
    z.object({ labels: z.array(labelSchema) }),
  ),
  changeOf(
    TASK_EVENT_TYPE.SPRINT_CHANGED,
    z.object({
      sprintId: z.uuid().nullable(),
      sprint: z.object({ id: z.uuid(), name: z.string() }).nullable(),
    }),
  ),
  z.object({
    type: z.literal(TASK_EVENT_TYPE.LINK_ADDED),
    before: z.null(),
    after: taskFeedLinkSchema,
  }),
  z.object({
    type: z.literal(TASK_EVENT_TYPE.LINK_REMOVED),
    before: taskFeedLinkSchema,
    after: z.null(),
  }),
  ...plainChangeSchemas,
])

const taskFeedEventSchema = z
  .object({
    kind: z.literal(TASK_FEED_ITEM_KIND.EVENT),
    id: z.uuid(),
    createdAt: z.iso.datetime(),
    actor: taskFeedUserSchema.nullable(),
  })
  .and(taskFeedEventChangeSchema)

const taskFeedCommentSchema = z.object({
  kind: z.literal(TASK_FEED_ITEM_KIND.COMMENT),
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  editedAt: z.iso.datetime().nullable(),
  author: taskFeedUserSchema.nullable(),
  body: z.string(),
})

export const taskFeedItemSchema = z.union([
  taskFeedEventSchema,
  taskFeedCommentSchema,
])

export const taskFeedResponseSchema = z.object({
  items: z.array(taskFeedItemSchema),
  nextCursor: taskFeedCursorSchema.nullable(),
})
