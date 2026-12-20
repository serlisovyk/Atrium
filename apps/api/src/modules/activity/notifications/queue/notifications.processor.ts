import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import { logFailedJob, logWorkerError, type JobAttempt } from '@common/queue'
import { NOTIFY_QUEUE, UNKNOWN_NOTIFY_JOB_MESSAGE } from '../notifications.constants'
import type { NotifyJob } from '../notifications.types'
import { NotificationsDispatchService } from './notifications-dispatch.service'

@Processor(NOTIFY_QUEUE)
export class NotificationsProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationsProcessor.name)

  constructor(private readonly dispatchService: NotificationsDispatchService) {
    super()
  }

  process(job: NotifyJob): Promise<void> {
    const { name, data } = job

    switch (name) {
      case NOTIFICATION_TYPE.TASK_ASSIGNED:
        return this.dispatchService.notifyTaskAssigned(data)
      case NOTIFICATION_TYPE.TASK_STATUS_CHANGED:
        return this.dispatchService.notifyTaskStatusChanged(data)
      case NOTIFICATION_TYPE.TASK_COMMENTED:
        return this.dispatchService.notifyTaskCommented(data)
      case NOTIFICATION_TYPE.COMMENT_MENTION:
        return this.dispatchService.notifyCommentMention(data)
      case NOTIFICATION_TYPE.PROJECT_GUEST_ADDED:
        return this.dispatchService.notifyProjectGuestAdded(data)
      case NOTIFICATION_TYPE.INVITE_ACCEPTED:
        return this.dispatchService.notifyInviteAccepted(data)
      default:
        return Promise.reject(
          new Error(`${UNKNOWN_NOTIFY_JOB_MESSAGE}: ${String(name)}`),
        )
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: JobAttempt | undefined, error: Error): void {
    logFailedJob(this.logger, job, error)
  }

  @OnWorkerEvent('error')
  onError(error: Error): void {
    logWorkerError(this.logger, error)
  }
}
