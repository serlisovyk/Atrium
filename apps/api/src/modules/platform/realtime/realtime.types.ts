import type { DefaultEventsMap, Server, Socket } from 'socket.io'
import type {
  ProjectDeletedEvent,
  ProjectEvent,
  LabelDeletedEvent,
  LabelEvent,
  ProjectResyncEvent,
  SOCKET_ERROR_CODE,
  SOCKET_EVENT,
  SprintDeletedEvent,
  SprintEvent,
  StatusDeletedEvent,
  StatusEvent,
  StatusMovedEvent,
  TaskChangedEvent,
  TaskAttachmentEvent,
  TaskAttachmentRemovedEvent,
  TaskCommentDeletedEvent,
  TaskCommentEvent,
  TaskDeletedEvent,
  TaskMovedEvent,
  TaskTemplateDeletedEvent,
  TaskTemplateEvent,
  TimeEntryDeletedEvent,
  TimeEntryEvent,
  TrashChangedEvent,
  WorkspaceEvent,
} from '@atrium/shared'
import type { AuthUser } from '@modules/identity/auth'

export type SocketErrorCode =
  (typeof SOCKET_ERROR_CODE)[keyof typeof SOCKET_ERROR_CODE]

export interface SocketErrorData {
  code: SocketErrorCode
}

export interface SocketError extends Error {
  data: SocketErrorData
}

export interface SocketData {
  user?: AuthUser
  name?: string
  avatarUrl?: string | null
  expiresAt?: number
}

export interface AuthenticatedUser {
  user: AuthUser
  name: string
  avatarUrl: string | null
  expiresAt: number
}

export type AuthSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>

export type AuthServer = Server<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  SocketData
>

type EventData<Event> = Omit<Event, 'originId'>

export interface WorkspaceEventData {
  [SOCKET_EVENT.WORKSPACE_UPDATED]: EventData<WorkspaceEvent>
  [SOCKET_EVENT.PROJECT_CREATED]: EventData<ProjectEvent>
  [SOCKET_EVENT.PROJECT_UPDATED]: EventData<ProjectEvent>
  [SOCKET_EVENT.PROJECT_ARCHIVED]: EventData<ProjectEvent>
  [SOCKET_EVENT.PROJECT_RESTORED]: EventData<ProjectEvent>
  [SOCKET_EVENT.PROJECT_DELETED]: EventData<ProjectDeletedEvent>
}

export interface ProjectEventData {
  [SOCKET_EVENT.PROJECT_RESYNC]: EventData<ProjectResyncEvent>
  [SOCKET_EVENT.STATUS_CREATED]: EventData<StatusEvent>
  [SOCKET_EVENT.STATUS_UPDATED]: EventData<StatusEvent>
  [SOCKET_EVENT.STATUS_MOVED]: EventData<StatusMovedEvent>
  [SOCKET_EVENT.STATUS_DELETED]: EventData<StatusDeletedEvent>
  [SOCKET_EVENT.LABEL_CREATED]: EventData<LabelEvent>
  [SOCKET_EVENT.LABEL_UPDATED]: EventData<LabelEvent>
  [SOCKET_EVENT.LABEL_DELETED]: EventData<LabelDeletedEvent>
  [SOCKET_EVENT.TASK_TEMPLATE_CREATED]: EventData<TaskTemplateEvent>
  [SOCKET_EVENT.TASK_TEMPLATE_UPDATED]: EventData<TaskTemplateEvent>
  [SOCKET_EVENT.TASK_TEMPLATE_DELETED]: EventData<TaskTemplateDeletedEvent>
  [SOCKET_EVENT.SPRINT_CREATED]: EventData<SprintEvent>
  [SOCKET_EVENT.SPRINT_UPDATED]: EventData<SprintEvent>
  [SOCKET_EVENT.SPRINT_DELETED]: EventData<SprintDeletedEvent>
  [SOCKET_EVENT.TASK_CREATED]: EventData<TaskChangedEvent>
  [SOCKET_EVENT.TASK_UPDATED]: EventData<TaskChangedEvent>
  [SOCKET_EVENT.TASK_MOVED]: EventData<TaskMovedEvent>
  [SOCKET_EVENT.TASK_DELETED]: EventData<TaskDeletedEvent>
  [SOCKET_EVENT.TASK_RESTORED]: EventData<TaskChangedEvent>
  [SOCKET_EVENT.TRASH_CHANGED]: EventData<TrashChangedEvent>
  [SOCKET_EVENT.COMMENT_CREATED]: EventData<TaskCommentEvent>
  [SOCKET_EVENT.COMMENT_UPDATED]: EventData<TaskCommentEvent>
  [SOCKET_EVENT.COMMENT_DELETED]: EventData<TaskCommentDeletedEvent>
  [SOCKET_EVENT.ATTACHMENT_ADDED]: EventData<TaskAttachmentEvent>
  [SOCKET_EVENT.ATTACHMENT_REMOVED]: EventData<TaskAttachmentRemovedEvent>
  [SOCKET_EVENT.TIME_ENTRY_CREATED]: EventData<TimeEntryEvent>
  [SOCKET_EVENT.TIME_ENTRY_UPDATED]: EventData<TimeEntryEvent>
  [SOCKET_EVENT.TIME_ENTRY_DELETED]: EventData<TimeEntryDeletedEvent>
}
