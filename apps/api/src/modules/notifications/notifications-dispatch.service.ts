import { Injectable } from '@nestjs/common'
import { NOTIFICATION_TYPE, type NotificationType } from '@atrium/shared'
import { TasksReadService, type TaskNotificationRow } from '@modules/tracker/tasks'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import type { Prisma } from '@common/prisma'
import { NotificationsService } from './notifications.service'
import { toCandidateIds, toParticipantIds } from './notifications.utils'
import type {
  InviteAcceptedJobData,
  ProjectGuestAddedJobData,
  TaskAssignedJobData,
  TaskCommentedJobData,
  TaskNotification,
  TaskStatusChangedJobData,
} from './notifications.types'

@Injectable()
export class NotificationsDispatchService {
  constructor(
    private readonly notificationsService: NotificationsService,
    private readonly tasksReadService: TasksReadService,
    private readonly workspaceAccessService: WorkspaceAccessService,
  ) {}

  notifyTaskAssigned(job: TaskAssignedJobData): Promise<void> {
    return this.notifyAboutTask(NOTIFICATION_TYPE.TASK_ASSIGNED, job, {}, () => [
      job.assigneeId,
    ])
  }

  notifyTaskStatusChanged(job: TaskStatusChangedJobData): Promise<void> {
    return this.notifyAboutTask(
      NOTIFICATION_TYPE.TASK_STATUS_CHANGED,
      job,
      { statusId: job.statusId },
      toParticipantIds,
    )
  }

  notifyTaskCommented(job: TaskCommentedJobData): Promise<void> {
    return this.notifyAboutTask(
      NOTIFICATION_TYPE.TASK_COMMENTED,
      job,
      { commentId: job.commentId },
      toParticipantIds,
    )
  }

  async notifyProjectGuestAdded(job: ProjectGuestAddedJobData): Promise<void> {
    const { workspaceId, projectId, actorId, userId } = job

    const recipientIds = await this.findViewers(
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

    await this.notificationsService.publish(
      toCandidateIds(editorIds, userId).map((recipientId) => ({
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
    job: { taskId: string; actorId: string },
    data: Prisma.InputJsonObject,
    pickCandidates: (target: TaskNotificationRow) => (string | null)[],
  ): Promise<void> {
    const { taskId, actorId } = job

    const target = await this.tasksReadService.findNotificationTarget(taskId)

    if (!target) return

    const { projectId, project } = target

    const recipientIds = await this.findViewers(
      project.workspaceId,
      projectId,
      toCandidateIds(pickCandidates(target), actorId),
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
