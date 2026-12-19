import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq'
import { Logger } from '@nestjs/common'
import { NOTIFICATION_TYPE } from '@atrium/shared'
import { toErrorReason } from '@shared/utils'
import { NOTIFY_QUEUE } from '../notifications.constants'
import type { NotifyJob, NotifyJobAttempt } from '../notifications.types'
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
        return Promise.reject(new Error(`Unknown notify job: ${String(name)}`))
    }
  }

  @OnWorkerEvent('failed')
  onFailed(job: NotifyJobAttempt | undefined, error: Error): void {
    if (!job) {
      this.logger.error(`A job failed: ${error.message}`)

      return
    }

    const { name, id, attemptsMade, opts } = job

    this.logger.error(
      `Job ${name} (${id}) failed on attempt ${attemptsMade} of ${opts.attempts}: ${error.message}`,
    )
  }

  @OnWorkerEvent('error')
  onError(error: Error): void {
    this.logger.warn(`Queue worker error: ${toErrorReason(error)}`)
  }
}
