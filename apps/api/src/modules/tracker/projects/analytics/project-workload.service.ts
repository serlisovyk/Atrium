import { Injectable } from '@nestjs/common'
import type { ProjectAnalyticsQuery, ProjectWorkloadResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TasksStatsService } from '@modules/tracker/tasks'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { toRange } from './project-analytics.utils'
import {
  toLoadRange,
  toPeriod,
  toPersonIds,
  toWorkload,
} from './project-workload.utils'

@Injectable()
export class ProjectWorkloadService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksStatsService: TasksStatsService,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly usersService: UsersService,
  ) {}

  async findWorkload(
    context: WorkspaceContext,
    userId: string,
    key: string,
    query: ProjectAnalyticsQuery,
  ): Promise<ProjectWorkloadResponse> {
    const { id: projectId } = await this.projectAccessService.findVisibleToEditor(
      context,
      userId,
      key,
    )

    const { weeks, tz } = query

    const period = toPeriod(toRange(new Date(), weeks, tz))

    const [loads, sums] = await Promise.all([
      this.tasksStatsService.getCountByAssignee(projectId, toLoadRange(period)),
      this.timeEntriesService.sumByAuthor(
        projectId,
        new Date(period.from),
        new Date(period.to),
      ),
    ])

    const users = await this.usersService.findSummariesByIds(
      toPersonIds(loads, sums),
    )

    const names = new Map(users.map(({ id, name }) => [id, name]))

    const { people, unassigned } = toWorkload({ loads, sums, names })

    const workload = { period, people, unassigned }

    return { workload }
  }
}
