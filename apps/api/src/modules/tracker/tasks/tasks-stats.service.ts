import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toOverdueWhere } from './tasks-list.utils'
import type { TaskPriorityCount, TaskStatusCount } from './tasks.types'

@Injectable()
export class TasksStatsService {
  constructor(private readonly prisma: PrismaService) {}

  async countByStatus(projectId: string): Promise<TaskStatusCount[]> {
    const groups = await this.prisma.task.groupBy({
      by: ['statusId'],
      where: { projectId },
      _count: { _all: true },
    })

    return groups.map(({ statusId, _count }) => ({ statusId, count: _count._all }))
  }

  async countByPriority(projectId: string): Promise<TaskPriorityCount[]> {
    const groups = await this.prisma.task.groupBy({
      by: ['priority'],
      where: { projectId },
      _count: { _all: true },
    })

    return groups.map(({ priority, _count }) => ({ priority, count: _count._all }))
  }

  countOverdue(projectId: string, today: string): Promise<number> {
    return this.prisma.task.count({
      where: { projectId, ...toOverdueWhere(today) },
    })
  }
}
