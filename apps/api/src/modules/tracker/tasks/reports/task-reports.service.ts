import { Injectable } from '@nestjs/common'
import { TasksRepository } from '../tasks.repository'
import type {
  SubtaskLinkRow,
  TaskAssigneeLoad,
  TaskChartRow,
  TaskLoadRange,
  TaskPriorityCount,
  TaskReportRow,
  TaskStatusCount,
} from '../tasks.types'
import { TaskReportsRepository } from './task-reports.repository'
import { toAssigneeLoads } from './task-reports.utils'

@Injectable()
export class TaskReportsService {
  constructor(
    private readonly taskReportsRepository: TaskReportsRepository,
    private readonly tasksRepository: TasksRepository,
  ) {}

  getCountByStatus(projectId: string): Promise<TaskStatusCount[]> {
    return this.taskReportsRepository.countByStatus(projectId)
  }

  getCountByPriority(projectId: string): Promise<TaskPriorityCount[]> {
    return this.taskReportsRepository.countByPriority(projectId)
  }

  getOverdueCount(projectId: string, today: string): Promise<number> {
    return this.taskReportsRepository.countOverdue(projectId, today)
  }

  async getCountByAssignee(
    projectId: string,
    range: TaskLoadRange,
  ): Promise<TaskAssigneeLoad[]> {
    const { today } = range

    const [open, overdue, closed] = await Promise.all([
      this.taskReportsRepository.countOpenByAssignee(projectId),
      this.taskReportsRepository.countOverdueByAssignee(projectId, today),
      this.taskReportsRepository.countClosedByAssignee(projectId, range),
    ])

    return toAssigneeLoads({ open, overdue, closed })
  }

  findChartTasks(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskChartRow[]> {
    return this.taskReportsRepository.selectChartRowsInSprint(
      projectId,
      sprintId,
      taskIds,
    )
  }

  findSprintReportTasks(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.taskReportsRepository.selectReportRowsInSprint(
      projectId,
      sprintId,
      taskIds,
    )
  }

  async findReportTasks(
    projectId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    if (taskIds.length === 0) return []

    const rows = await this.taskReportsRepository.selectReportRows(
      projectId,
      taskIds,
    )

    const foundIds = new Set(rows.map(({ id }) => id))

    const parentIds = new Set<string>()

    for (const { parentId } of rows) {
      if (parentId && !foundIds.has(parentId)) parentIds.add(parentId)
    }

    if (parentIds.size === 0) return rows

    const parents = await this.taskReportsRepository.selectReportRows(projectId, [
      ...parentIds,
    ])

    return [...rows, ...parents]
  }

  findSubtaskLinks(parentIds: readonly string[]): Promise<SubtaskLinkRow[]> {
    return this.tasksRepository.selectSubtaskLinks(parentIds)
  }
}
