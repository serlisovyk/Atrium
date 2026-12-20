import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import { toOverdueWhere, toSprintTasksWhere } from '../tasks-where.utils'
import { TASK_CHART_SELECT, TASK_REPORT_SELECT } from '../tasks.constants'
import type {
  TaskAssigneeCountRow,
  TaskAssigneeOpenRow,
  TaskChartRow,
  TaskLoadRange,
  TaskPriorityCount,
  TaskReportRow,
  TaskStatusCount,
} from '../tasks.types'
import { ACTIVE_TASK } from '../active'

@Injectable()
export class TaskReportsRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectChartRowsInSprint(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskChartRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_CHART_SELECT,
    })
  }

  selectReportRowsInSprint(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_REPORT_SELECT,
    })
  }

  selectReportRows(
    projectId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.prisma.db.task.findMany({
      where: { projectId, id: { in: [...taskIds] }, ...ACTIVE_TASK },
      select: TASK_REPORT_SELECT,
    })
  }

  async countByStatus(projectId: string): Promise<TaskStatusCount[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['statusId'],
      where: { projectId, ...ACTIVE_TASK },
      _count: { _all: true },
    })

    return groups.map(({ statusId, _count }) => ({ statusId, count: _count._all }))
  }

  async countByPriority(projectId: string): Promise<TaskPriorityCount[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['priority'],
      where: { projectId, ...ACTIVE_TASK },
      _count: { _all: true },
    })

    return groups.map(({ priority, _count }) => ({ priority, count: _count._all }))
  }

  countOverdue(projectId: string, today: string): Promise<number> {
    return this.prisma.db.task.count({
      where: { projectId, ...ACTIVE_TASK, ...toOverdueWhere(today) },
    })
  }

  async countOpenByAssignee(projectId: string): Promise<TaskAssigneeOpenRow[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['assigneeId'],
      where: { projectId, closedAt: null, ...ACTIVE_TASK },
      _count: { _all: true },
      _sum: { estimateMinutes: true },
    })

    return groups.map(({ assigneeId, _count, _sum }) => ({
      assigneeId,
      count: _count._all,
      estimateMinutes: _sum.estimateMinutes ?? 0,
    }))
  }

  async countOverdueByAssignee(
    projectId: string,
    today: string,
  ): Promise<TaskAssigneeCountRow[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['assigneeId'],
      where: { projectId, ...ACTIVE_TASK, ...toOverdueWhere(today) },
      _count: { _all: true },
    })

    return groups.map(({ assigneeId, _count }) => ({
      assigneeId,
      count: _count._all,
    }))
  }

  async countClosedByAssignee(
    projectId: string,
    range: TaskLoadRange,
  ): Promise<TaskAssigneeCountRow[]> {
    const { closedFrom, closedTo } = range

    const groups = await this.prisma.db.task.groupBy({
      by: ['assigneeId'],
      where: {
        projectId,
        ...ACTIVE_TASK,
        closedAt: { gte: closedFrom, lt: closedTo },
      },
      _count: { _all: true },
    })

    return groups.map(({ assigneeId, _count }) => ({
      assigneeId,
      count: _count._all,
    }))
  }
}
