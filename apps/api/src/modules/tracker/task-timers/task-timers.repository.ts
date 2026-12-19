import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { deleteTimers } from './task-timers.sql'
import { TASK_TIMER_SELECT, TIMER_REF_SELECT } from './task-timers.constants'
import type {
  NewTaskTimer,
  TaskTimerRow,
  TimerIdRow,
  TimerRef,
} from './task-timers.types'

@Injectable()
export class TaskTimersRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectOfUser(userId: string): Promise<TaskTimerRow | null> {
    return this.prisma.db.taskTimer.findUnique({
      where: { userId },
      select: TASK_TIMER_SELECT,
    })
  }

  selectRowsInProject(projectId: string): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { task: { projectId } },
      select: TASK_TIMER_SELECT,
    })
  }

  selectRowsOfUserInWorkspace(
    userId: string,
    workspaceId: string,
  ): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { userId, task: { project: { workspaceId } } },
      select: TASK_TIMER_SELECT,
    })
  }

  selectRowsOfUserInProject(
    userId: string,
    projectId: string,
  ): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { userId, task: { projectId } },
      select: TASK_TIMER_SELECT,
    })
  }

  selectRowsStartedBefore(cutoff: Date): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { startedAt: { lt: cutoff } },
      select: TASK_TIMER_SELECT,
    })
  }

  selectRowsOnTasks(taskIds: readonly string[]): Promise<TaskTimerRow[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { taskId: { in: [...taskIds] } },
      select: TASK_TIMER_SELECT,
    })
  }

  selectRefsInProject(projectId: string): Promise<TimerRef[]> {
    return this.prisma.db.taskTimer.findMany({
      where: { task: { projectId } },
      select: TIMER_REF_SELECT,
    })
  }

  insert(data: NewTaskTimer): Promise<TaskTimerRow> {
    return this.prisma.db.taskTimer.create({ data, select: TASK_TIMER_SELECT })
  }

  async deleteByIds(timerIds: readonly string[]): Promise<Set<string>> {
    const rows = await this.prisma.db.$queryRaw<TimerIdRow[]>(deleteTimers(timerIds))

    return new Set(rows.map(({ id }) => id))
  }

  async deleteById(timerId: string): Promise<boolean> {
    const { count } = await this.prisma.db.taskTimer.deleteMany({
      where: { id: timerId },
    })

    return count > 0
  }
}
