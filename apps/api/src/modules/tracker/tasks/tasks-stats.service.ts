import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toOverdueWhere } from './tasks-list.utils'
import { toAssigneeLoads } from './tasks-stats.utils'
import type {
  TaskAssigneeLoad,
  TaskLoadRange,
  TaskPriorityCount,
  TaskStatusCount,
} from './tasks.types'

@Injectable()
export class TasksStatsService {
  constructor(private readonly prisma: PrismaService) {}

  async countByStatus(projectId: string): Promise<TaskStatusCount[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['statusId'],
      where: { projectId },
      _count: { _all: true },
    })

    return groups.map(({ statusId, _count }) => ({ statusId, count: _count._all }))
  }

  async countByPriority(projectId: string): Promise<TaskPriorityCount[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['priority'],
      where: { projectId },
      _count: { _all: true },
    })

    return groups.map(({ priority, _count }) => ({ priority, count: _count._all }))
  }

  countOverdue(projectId: string, today: string): Promise<number> {
    return this.prisma.db.task.count({
      where: { projectId, ...toOverdueWhere(today) },
    })
  }

  async countByAssignee(
    projectId: string,
    range: TaskLoadRange,
  ): Promise<TaskAssigneeLoad[]> {
    const { today, closedFrom, closedTo } = range

    const [open, overdue, closed] = await Promise.all([
      this.prisma.db.task.groupBy({
        by: ['assigneeId'],
        where: { projectId, closedAt: null },
        _count: { _all: true },
        _sum: { estimateMinutes: true },
      }),
      this.prisma.db.task.groupBy({
        by: ['assigneeId'],
        where: { projectId, ...toOverdueWhere(today) },
        _count: { _all: true },
      }),
      this.prisma.db.task.groupBy({
        by: ['assigneeId'],
        where: { projectId, closedAt: { gte: closedFrom, lt: closedTo } },
        _count: { _all: true },
      }),
    ])

    return toAssigneeLoads({ open, overdue, closed })
  }
}
