import { Injectable } from '@nestjs/common'
import { NOTIFICATION_TYPE, type NotificationType } from '@atrium/shared'
import {
  TaskRemindersService,
  type TaskReminderTarget,
} from '@modules/tracker/tasks/reminders'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { NotificationsService } from '../notifications.service'
import { NotificationPreferencesService } from '../preferences'
import {
  toReminderNotifications,
  toToday,
  toTomorrow,
} from './notification-reminders.utils'
import { REMINDER_BATCH_SIZE } from './notification-reminders.constants'

@Injectable()
export class NotificationRemindersService {
  constructor(
    private readonly taskRemindersService: TaskRemindersService,
    private readonly notificationsService: NotificationsService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly notificationPreferencesService: NotificationPreferencesService,
  ) {}

  remindDueSoon(now: Date): Promise<number> {
    const tomorrow = toTomorrow(now)

    return this.remindAll(
      NOTIFICATION_TYPE.TASK_DUE_SOON,
      () => this.taskRemindersService.findDueOn(tomorrow, REMINDER_BATCH_SIZE),
      (ids) => this.taskRemindersService.markDueSoon(ids, tomorrow),
    )
  }

  remindOverdue(now: Date): Promise<number> {
    const today = toToday(now)

    return this.remindAll(
      NOTIFICATION_TYPE.TASK_OVERDUE,
      () => this.taskRemindersService.findOverdueBefore(today, REMINDER_BATCH_SIZE),
      (ids) => this.taskRemindersService.markOverdue(ids, today),
    )
  }

  private async remindAll(
    type: NotificationType,
    findBatch: () => Promise<TaskReminderTarget[]>,
    mark: (ids: string[]) => Promise<void>,
  ): Promise<number> {
    let total = 0

    let hasMore = true

    while (hasMore) {
      const targets = await findBatch()

      total += await this.remindBatch(type, targets)

      await mark(targets.map(({ id }) => id))

      hasMore = targets.length === REMINDER_BATCH_SIZE
    }

    return total
  }

  private async remindBatch(
    type: NotificationType,
    targets: readonly TaskReminderTarget[],
  ): Promise<number> {
    const viewing = await this.findViewing(targets)

    const enabledIds = await this.notificationPreferencesService.findEnabledUserIds(
      type,
      [...new Set(viewing.map(({ assigneeId }) => assigneeId))],
    )

    const recipients = viewing.filter(({ assigneeId }) =>
      enabledIds.includes(assigneeId),
    )

    const notifications = toReminderNotifications(type, recipients)

    await this.notificationsService.publish(notifications)

    return notifications.length
  }

  private async findViewing(
    targets: readonly TaskReminderTarget[],
  ): Promise<TaskReminderTarget[]> {
    const answers = await this.workspaceAccessService.canViewProjects(
      targets.map(({ assigneeId, workspaceId, projectId }) => ({
        userId: assigneeId,
        workspaceId,
        projectId,
      })),
    )

    return targets.filter((_target, index) => answers[index])
  }
}
