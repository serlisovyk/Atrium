import { Injectable } from '@nestjs/common'
import { TaskRemindersRepository } from './task-reminders.repository'
import { toReminderTargets } from './task-reminders.utils'
import type { TaskReminderTarget } from './task-reminders.types'

@Injectable()
export class TaskRemindersService {
  constructor(private readonly taskRemindersRepository: TaskRemindersRepository) {}

  async findDueOn(day: Date, take: number): Promise<TaskReminderTarget[]> {
    const rows = await this.taskRemindersRepository.selectDueSoonOn(day, take)

    return toReminderTargets(rows)
  }

  async findOverdueBefore(today: Date, take: number): Promise<TaskReminderTarget[]> {
    const rows = await this.taskRemindersRepository.selectOverdueBefore(today, take)

    return toReminderTargets(rows)
  }

  async markDueSoon(ids: readonly string[], day: Date): Promise<void> {
    if (ids.length === 0) return

    await this.taskRemindersRepository.updateDueSoonReminded(ids, day)
  }

  async markOverdue(ids: readonly string[], today: Date): Promise<void> {
    if (ids.length === 0) return

    await this.taskRemindersRepository.updateOverdueReminded(ids, today)
  }
}
