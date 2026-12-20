import type { Job } from 'bullmq'
import type {
  NOTIFICATION_TYPE,
  NotificationType,
  WorkspaceRole,
} from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  NOTIFICATION_REF_SELECT,
  NOTIFICATION_SELECT,
  UNREAD_NOTIFICATION_SELECT,
} from './notifications.constants'

export type NotificationRow = Prisma.NotificationGetPayload<
  SelectQuery<typeof NOTIFICATION_SELECT>
>

export type NotificationRef = Prisma.NotificationGetPayload<
  SelectQuery<typeof NOTIFICATION_REF_SELECT>
>

export type UnreadNotificationRow = Prisma.NotificationGetPayload<
  SelectQuery<typeof UNREAD_NOTIFICATION_SELECT>
>

export interface NotificationCollapse {
  id: string
  actorId: string | undefined
  data: Prisma.InputJsonObject
}

export interface NotificationIdRow {
  id: string
}

export interface UnreadTarget {
  type: NotificationType
  taskId: string
  userIds: string[]
}

export interface RecipientKeyParts {
  type: NotificationType
  taskId?: string | null | undefined
  userId: string
}

export interface NotificationCollapseResult {
  collapsed: NotificationRef[]
  remaining: NewNotification[]
}

export interface NotificationPosition {
  createdAt: Date
  id: string
}

export interface NotificationPageQuery {
  userId: string
  isUnreadOnly: boolean
  before: NotificationPosition | undefined
  take: number
}

export interface TaskJobData {
  taskId: string
  actorId: string
}

export interface TaskAssignedJobData extends TaskJobData {
  assigneeId: string
}

export interface TaskStatusChangedJobData extends TaskJobData {
  statusId: string
}

export interface TaskCommentedJobData extends TaskJobData {
  commentId: string
  mentionedIds: string[]
}

export interface CommentMentionJobData {
  taskId: string
  actorId: string
  commentId: string
  userIds: string[]
}

export interface ProjectGuestAddedJobData {
  workspaceId: string
  projectId: string
  actorId: string
  userId: string
}

export interface InviteAcceptedJobData {
  workspaceId: string
  userId: string
  role: WorkspaceRole
}

export interface NotifyJobData {
  [NOTIFICATION_TYPE.TASK_ASSIGNED]: TaskAssignedJobData
  [NOTIFICATION_TYPE.TASK_STATUS_CHANGED]: TaskStatusChangedJobData
  [NOTIFICATION_TYPE.TASK_COMMENTED]: TaskCommentedJobData
  [NOTIFICATION_TYPE.COMMENT_MENTION]: CommentMentionJobData
  [NOTIFICATION_TYPE.PROJECT_GUEST_ADDED]: ProjectGuestAddedJobData
  [NOTIFICATION_TYPE.INVITE_ACCEPTED]: InviteAcceptedJobData
}

export type NotifyJobName = keyof NotifyJobData

type NotifyJobOf<Name extends NotifyJobName> = Job<NotifyJobData[Name], void, Name>

export type NotifyJob = { [Name in NotifyJobName]: NotifyJobOf<Name> }[NotifyJobName]

interface NewNotificationBase {
  userId: string
  type: NotificationType
  actorId?: string
  data?: Prisma.InputJsonObject
}

export interface WorkspaceNotification extends NewNotificationBase {
  workspaceId?: string
  projectId?: undefined
  taskId?: undefined
}

export interface ProjectNotification extends NewNotificationBase {
  workspaceId: string
  projectId: string
  taskId?: undefined
}

export interface TaskNotification extends NewNotificationBase {
  workspaceId: string
  projectId: string
  taskId: string
}

export type NewNotification =
  WorkspaceNotification | ProjectNotification | TaskNotification
