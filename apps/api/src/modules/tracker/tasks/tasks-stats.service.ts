import { Injectable } from '@nestjs/common'
import { TasksRepository } from './tasks.repository'
import { toAssigneeLoads } from './tasks-stats.utils'
import type {
  TaskAssigneeLoad,
  TaskLoadRange,
  TaskPriorityCount,
  TaskStatusCount,
} from './tasks.types'

@Injectable()
export class TasksStatsService {
  constructor(private readonly tasksRepository: TasksRepository) {}

  async getCountByStatus(projectId: string): Promise<TaskStatusCount[]> {
    const groups = await this.tasksRepository.countByStatus(projectId)

    return groups.map(({ statusId, _count }) => ({ statusId, count: _count._all }))
  }

  async getCountByPriority(projectId: string): Promise<TaskPriorityCount[]> {
    const groups = await this.tasksRepository.countByPriority(projectId)

    return groups.map(({ priority, _count }) => ({ priority, count: _count._all }))
  }

  getOverdueCount(projectId: string, today: string): Promise<number> {
    return this.tasksRepository.countOverdue(projectId, today)
  }

  async getCountByAssignee(
    projectId: string,
    range: TaskLoadRange,
  ): Promise<TaskAssigneeLoad[]> {
    const { today } = range

    const [open, overdue, closed] = await Promise.all([
      this.tasksRepository.countOpenByAssignee(projectId),
      this.tasksRepository.countOverdueByAssignee(projectId, today),
      this.tasksRepository.countClosedByAssignee(projectId, range),
    ])

    return toAssigneeLoads({ open, overdue, closed })
  }
}
