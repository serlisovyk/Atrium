import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { markDueSoonReminded, markOverdueReminded } from './task-reminders.sql'
import {
  REMINDABLE_TASK,
  REMINDER_TASK_ORDER,
  REMINDER_TASK_SELECT,
} from './task-reminders.constants'
import type { ReminderTaskRow } from './task-reminders.types'

@Injectable()
export class TaskRemindersRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectDueSoonOn(day: Date, take: number): Promise<ReminderTaskRow[]> {
    return this.prisma.db.task.findMany({
      where: {
        ...REMINDABLE_TASK,
        dueDate: day,
        OR: [{ dueSoonRemindedFor: null }, { dueSoonRemindedFor: { not: day } }],
      },
      select: REMINDER_TASK_SELECT,
      orderBy: [...REMINDER_TASK_ORDER],
      take,
    })
  }

  selectOverdueBefore(today: Date, take: number): Promise<ReminderTaskRow[]> {
    const { dueDate } = this.prisma.db.task.fields

    return this.prisma.db.task.findMany({
      where: {
        ...REMINDABLE_TASK,
        dueDate: { lt: today },
        OR: [
          { overdueRemindedFor: null },
          { overdueRemindedFor: { lt: dueDate } },
          { overdueRemindedFor: { gt: dueDate } },
        ],
      },
      select: REMINDER_TASK_SELECT,
      orderBy: [...REMINDER_TASK_ORDER],
      take,
    })
  }

  async updateDueSoonReminded(ids: readonly string[], day: Date): Promise<void> {
    await this.prisma.db.$executeRaw(markDueSoonReminded(ids, day))
  }

  async updateOverdueReminded(ids: readonly string[], today: Date): Promise<void> {
    await this.prisma.db.$executeRaw(markOverdueReminded(ids, today))
  }
}
