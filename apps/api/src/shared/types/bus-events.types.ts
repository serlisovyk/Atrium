import type { NotificationRef } from '@modules/activity/notifications'
import type { SessionEndedPayload } from '@modules/identity/sessions'
import type {
  LabelChangedPayload,
  LabelDeletedPayload,
} from '@modules/tracker/labels'
import type {
  ProjectChangedPayload,
  ProjectDeletedPayload,
} from '@modules/tracker/projects'
import type {
  ProjectGuestAddedPayload,
  ProjectGuestRemovedPayload,
} from '@modules/tracker/projects/guests'
import type {
  SprintCreatedPayload,
  SprintDeletedPayload,
  SprintUpdatedPayload,
} from '@modules/tracker/sprints'
import type {
  StatusCreatedPayload,
  StatusDeletedPayload,
  StatusMovedPayload,
  StatusUpdatedPayload,
} from '@modules/tracker/statuses'
import type {
  TaskTimerDiscardedPayload,
  TaskTimerStartedPayload,
  TaskTimerStoppedPayload,
} from '@modules/tracker/task-timers'
import type {
  TaskCreatedPayload,
  TaskDeletedPayload,
  TaskLinkedPayload,
  TaskMovedPayload,
  TaskPurgedPayload,
  TaskRestoredPayload,
  TaskUpdatedPayload,
} from '@modules/tracker/tasks'
import type {
  TaskAttachmentAddedPayload,
  TaskAttachmentRemovedPayload,
} from '@modules/tracker/tasks/attachments'
import type {
  TaskCommentChangedPayload,
  TaskCommentDeletedPayload,
  TaskCommentMentionedPayload,
} from '@modules/tracker/tasks/comments'
import type {
  TaskTemplateChangedPayload,
  TaskTemplateDeletedPayload,
} from '@modules/tracker/tasks/templates'
import type {
  TaskTimeEntryChangedPayload,
  TaskTimeEntryDeletedPayload,
} from '@modules/tracker/tasks/time-entries'
import type { InviteAcceptedPayload } from '@modules/workspaces/invites'
import type {
  MemberRemovedPayload,
  MemberRoleChangedPayload,
} from '@modules/workspaces/members'
import type {
  WorkspaceDeletedPayload,
  WorkspaceUpdatedPayload,
} from '@modules/workspaces/workspaces'
import type {
  INVITE_BUS_EVENT,
  LABEL_BUS_EVENT,
  MEMBER_BUS_EVENT,
  NOTIFICATION_BUS_EVENT,
  PROJECT_BUS_EVENT,
  PROJECT_GUEST_BUS_EVENT,
  SESSION_BUS_EVENT,
  SPRINT_BUS_EVENT,
  STATUS_BUS_EVENT,
  TASK_ATTACHMENT_BUS_EVENT,
  TASK_BUS_EVENT,
  TASK_COMMENT_BUS_EVENT,
  TASK_TEMPLATE_BUS_EVENT,
  TASK_TIME_ENTRY_BUS_EVENT,
  TASK_TIMER_BUS_EVENT,
  WORKSPACE_BUS_EVENT,
} from '../constants'

export interface BusEventMap {
  [SESSION_BUS_EVENT.ENDED]: SessionEndedPayload
  [NOTIFICATION_BUS_EVENT.CREATED]: NotificationRef
  [LABEL_BUS_EVENT.CREATED]: LabelChangedPayload
  [LABEL_BUS_EVENT.UPDATED]: LabelChangedPayload
  [LABEL_BUS_EVENT.DELETED]: LabelDeletedPayload
  [PROJECT_GUEST_BUS_EVENT.ADDED]: ProjectGuestAddedPayload
  [PROJECT_GUEST_BUS_EVENT.REMOVED]: ProjectGuestRemovedPayload
  [PROJECT_BUS_EVENT.CREATED]: ProjectChangedPayload
  [PROJECT_BUS_EVENT.UPDATED]: ProjectChangedPayload
  [PROJECT_BUS_EVENT.ARCHIVED]: ProjectChangedPayload
  [PROJECT_BUS_EVENT.RESTORED]: ProjectChangedPayload
  [PROJECT_BUS_EVENT.DELETED]: ProjectDeletedPayload
  [SPRINT_BUS_EVENT.CREATED]: SprintCreatedPayload
  [SPRINT_BUS_EVENT.UPDATED]: SprintUpdatedPayload
  [SPRINT_BUS_EVENT.DELETED]: SprintDeletedPayload
  [STATUS_BUS_EVENT.CREATED]: StatusCreatedPayload
  [STATUS_BUS_EVENT.UPDATED]: StatusUpdatedPayload
  [STATUS_BUS_EVENT.MOVED]: StatusMovedPayload
  [STATUS_BUS_EVENT.DELETED]: StatusDeletedPayload
  [TASK_TEMPLATE_BUS_EVENT.CREATED]: TaskTemplateChangedPayload
  [TASK_TEMPLATE_BUS_EVENT.UPDATED]: TaskTemplateChangedPayload
  [TASK_TEMPLATE_BUS_EVENT.DELETED]: TaskTemplateDeletedPayload
  [TASK_TIMER_BUS_EVENT.STARTED]: TaskTimerStartedPayload
  [TASK_TIMER_BUS_EVENT.STOPPED]: TaskTimerStoppedPayload
  [TASK_TIMER_BUS_EVENT.DISCARDED]: TaskTimerDiscardedPayload
  [TASK_ATTACHMENT_BUS_EVENT.ADDED]: TaskAttachmentAddedPayload
  [TASK_ATTACHMENT_BUS_EVENT.REMOVED]: TaskAttachmentRemovedPayload
  [TASK_COMMENT_BUS_EVENT.CREATED]: TaskCommentChangedPayload
  [TASK_COMMENT_BUS_EVENT.UPDATED]: TaskCommentChangedPayload
  [TASK_COMMENT_BUS_EVENT.DELETED]: TaskCommentDeletedPayload
  [TASK_COMMENT_BUS_EVENT.MENTIONED]: TaskCommentMentionedPayload
  [TASK_BUS_EVENT.CREATED]: TaskCreatedPayload
  [TASK_BUS_EVENT.UPDATED]: TaskUpdatedPayload
  [TASK_BUS_EVENT.MOVED]: TaskMovedPayload
  [TASK_BUS_EVENT.DELETED]: TaskDeletedPayload
  [TASK_BUS_EVENT.RESTORED]: TaskRestoredPayload
  [TASK_BUS_EVENT.PURGED]: TaskPurgedPayload
  [TASK_BUS_EVENT.LINKED]: TaskLinkedPayload
  [TASK_BUS_EVENT.UNLINKED]: TaskLinkedPayload
  [TASK_TIME_ENTRY_BUS_EVENT.CREATED]: TaskTimeEntryChangedPayload
  [TASK_TIME_ENTRY_BUS_EVENT.UPDATED]: TaskTimeEntryChangedPayload
  [TASK_TIME_ENTRY_BUS_EVENT.DELETED]: TaskTimeEntryDeletedPayload
  [INVITE_BUS_EVENT.ACCEPTED]: InviteAcceptedPayload
  [MEMBER_BUS_EVENT.ROLE_CHANGED]: MemberRoleChangedPayload
  [MEMBER_BUS_EVENT.REMOVED]: MemberRemovedPayload
  [WORKSPACE_BUS_EVENT.UPDATED]: WorkspaceUpdatedPayload
  [WORKSPACE_BUS_EVENT.DELETED]: WorkspaceDeletedPayload
}

export type BusEventName = keyof BusEventMap
