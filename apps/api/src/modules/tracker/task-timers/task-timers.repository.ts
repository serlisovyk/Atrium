import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { TASK_TIMER_SELECT, TIMER_REF_SELECT } from './task-timers.constants'
import type { NewTaskTimer, TaskTimerRow, TimerRef } from './task-timers.types'

@Injectable()
export class TaskTimersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOfUser(userId: string): Promise<TaskTimerRow | null> {
    return this.prisma.db.taskTimer.findUnique({
      where: { userId },
      select: TASK_TIMER_SELECT,
    })
  }

  findRowsInProject(projectId: string): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { task: { projectId } },
      select: TASK_TIMER_SELECT,
    })
  }

  findRowsOfUserInWorkspace(
    userId: string,
    workspaceId: string,
  ): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { userId, task: { project: { workspaceId } } },
      select: TASK_TIMER_SELECT,
    })
  }

  findRowsOfUserInProject(
    userId: string,
    projectId: string,
  ): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { userId, task: { projectId } },
      select: TASK_TIMER_SELECT,
    })
  }

  findRowsStartedBefore(cutoff: Date): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { startedAt: { lt: cutoff } },
      select: TASK_TIMER_SELECT,
    })
  }

  findRowsOnTasks(taskIds: readonly string[]): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { taskId: { in: [...taskIds] } },
      select: TASK_TIMER_SELECT,
    })
  }

  findRefsInProject(projectId: string): Promise<TimerRef[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { task: { projectId } },
      select: TIMER_REF_SELECT,
    })
  }

  create(data: NewTaskTimer): Promise<TaskTimerRow> {
    return this.prisma.db.taskTimer.create({ data, select: TASK_TIMER_SELECT })
  }

  async deleteById(timerId: string): Promise<boolean> {
    const { count } = await this.prisma.db.taskTimer.deleteMany({
      where: { id: timerId },
    })

    return count > 0
  }
}
