import { Injectable } from '@nestjs/common'
import { NOTIFICATION_TYPE, type NotificationType } from '@atrium/shared'
import { TasksReadService } from '@modules/tracker/tasks'
import { TaskWatchersService } from '@modules/tracker/tasks/watchers'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import type { Prisma } from '@common/prisma'
import { NotificationsService } from '../notifications.service'
import { toCandidateIds } from '../notifications.utils'
import { NO_NOTIFICATION_DATA } from '../notifications.constants'
import type {
  CommentMentionJobData,
  InviteAcceptedJobData,
  ProjectGuestAddedJobData,
  TaskAssignedJobData,
  TaskCommentedJobData,
  TaskJobData,
  TaskNotification,
  TaskStatusChangedJobData,
} from '../notifications.types'
import { NotificationPreferencesService } from '../preferences'

@Injectable()
export class NotificationsDispatchService {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly tasksReadService: TasksReadService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly taskWatchersService: TaskWatchersService,
    private readonly notificationPreferencesService: NotificationPreferencesService,
  ) {}

  notifyTaskAssigned(job: TaskAssignedJobData): Promise<void> {
    return this.notifyAboutTask(
      NOTIFICATION_TYPE.TASK_ASSIGNED,
      job,
      NO_NOTIFICATION_DATA,
      () => Promise.resolve([job.assigneeId]),
    )
  }

  notifyTaskStatusChanged(job: TaskStatusChangedJobData): Promise<void> {
    return this.notifyAboutTask(
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      job,
      { statusId: job.statusId },
      () => this.taskWatchersService.findWatcherIds(job.taskId),
    )
  }

  notifyTaskCommented(job: TaskCommentedJobData): Promise<void> {
    return this.notifyAboutTask(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      job,
      { commentId: job.commentId },
      async () => {
        const watcherIds = await this.taskWatchersService.findWatcherIds(job.taskId)

        return watcherIds.filter((id) => !job.mentionedIds.includes(id))
      },
    )
  }

  notifyCommentMention(job: CommentMentionJobData): Promise<void> {
    return this.notifyAboutTask(
      NOTIFICATION_TYPE.COMMENT_MENTION,
      job,
      { commentId: job.commentId },
      () => Promise.resolve(job.userIds),
    )
  }

  async notifyProjectGuestAdded(job: ProjectGuestAddedJobData): Promise<void> {
    const { workspaceId, projectId, actorId, userId } = job

    const recipientIds = await this.findRecipients(
      NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
      workspaceId,
      projectId,
      toCandidateIds([userId], actorId),
    )

    await this.notificationsService.publish(
      recipientIds.map((recipientId) => ({
        userId: recipientId,
        type: NOTIFICATION_TYPE.PROJECT_GUEST_ADDED,
        actorId,
        workspaceId,
        projectId,
      })),
    )
  }

  async notifyInviteAccepted(job: InviteAcceptedJobData): Promise<void> {
    const { workspaceId, userId, role } = job

    const editorIds = await this.workspaceAccessService.findEditorIds(workspaceId)

    const recipientIds =
      await this.notificationPreferencesService.findEnabledUserIds(
        NOTIFICATION_TYPE.INVITE_ACCEPTED,
        toCandidateIds(editorIds, userId),
      )

    await this.notificationsService.publish(
      recipientIds.map((recipientId) => ({
        userId: recipientId,
        type: NOTIFICATION_TYPE.INVITE_ACCEPTED,
        actorId: userId,
        workspaceId,
        data: { role },
      })),
    )
  }

  private async notifyAboutTask(
    type: NotificationType,
    job: TaskJobData,
    data: Prisma.InputJsonObject,
    findCandidates: () => Promise<string[]>,
  ): Promise<void> {
    const { taskId, actorId } = job

    const target = await this.tasksReadService.findNotificationTarget(taskId)

    if (!target) return

    const { projectId, project } = target

    const candidateIds = await findCandidates()

    const recipientIds = await this.findRecipients(
      type,
      project.workspaceId,
      projectId,
      toCandidateIds(candidateIds, actorId),
    )

    const notifications: TaskNotification[] = recipientIds.map((userId) => ({
      userId,
      type,
      actorId,
      workspaceId: project.workspaceId,
      projectId,
      taskId,
      data,
    }))

    await this.notificationsService.publish(notifications)
  }

  private async findRecipients(
    type: NotificationType,
    workspaceId: string,
    projectId: string,
    candidateIds: string[],
  ): Promise<string[]> {
    const viewerIds = await this.findViewers(workspaceId, projectId, candidateIds)

    return this.notificationPreferencesService.findEnabledUserIds(type, viewerIds)
  }

  private async findViewers(
    workspaceId: string,
    projectId: string,
    candidateIds: string[],
  ): Promise<string[]> {
    if (candidateIds.length === 0) return []

    const viewerIds = await this.workspaceAccessService.findProjectViewerIds(
      workspaceId,
      projectId,
    )

    return candidateIds.filter((id) => viewerIds.includes(id))
  }
}
