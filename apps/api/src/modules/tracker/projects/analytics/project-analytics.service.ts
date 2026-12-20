import { Injectable } from '@nestjs/common'
import {
  STATUS_CATEGORY,
  type AnalyticsSprints,
  type ProjectAnalyticsQuery,
  type ProjectAnalyticsResponse,
  type ProjectWorkloadResponse,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SprintsService } from '@modules/tracker/sprints'
import { SprintChartsService } from '@modules/tracker/sprints/charts'
import { StatusesService } from '@modules/tracker/statuses'
import { TaskReportsService } from '@modules/tracker/tasks'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import type { WorkspaceContext } from '@modules/workspaces/access'
import {
  toCategoryCounts,
  toCycleTime,
  toLoadRange,
  toPeriod,
  toPersonIds,
  toPriorityCounts,
  toRange,
  toThroughput,
  toWorkload,
} from './project-analytics.utils'

@Injectable()
export class ProjectAnalyticsService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly statusesService: StatusesService,
    private readonly taskReportsService: TaskReportsService,
    private readonly taskHistoryService: TaskHistoryService,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly sprintsService: SprintsService,
    private readonly sprintChartsService: SprintChartsService,
    private readonly usersService: UsersService,
  ) {}

  async summarize(
    context: WorkspaceContext,
    userId: string,
    key: string,
    query: ProjectAnalyticsQuery,
  ): Promise<ProjectAnalyticsResponse> {
    const { id: projectId, sprintsEnabled } =
      await this.projectAccessService.findVisible(context, userId, key)

    const { weeks, tz } = query

    const { weekStarts, ...period } = toRange(new Date(), weeks, tz)

    const statuses = await this.statusesService.findAll(projectId)

    const doneStatusIds = statuses
      .filter(({ category }) => category === STATUS_CATEGORY.DONE)
      .map(({ id }) => id)

    const [
      byStatus,
      byPriority,
      overdue,
      completions,
      cycle,
      spentMinutes,
      sprints,
    ] = await Promise.all([
      this.taskReportsService.getCountByStatus(projectId),
      this.taskReportsService.getCountByPriority(projectId),
      this.taskReportsService.getOverdueCount(projectId, period.to),
      this.taskHistoryService.findCompletionsByWeek(
        projectId,
        doneStatusIds,
        period.from,
        tz,
      ),
      this.taskHistoryService.findCycleStats(
        projectId,
        doneStatusIds,
        period.from,
        tz,
      ),
      this.timeEntriesService.sumByProject(
        projectId,
        new Date(period.from),
        new Date(period.to),
      ),
      this.findSprints(projectId, sprintsEnabled, tz),
    ])

    const total = byStatus.reduce((sum, { count }) => sum + count, 0)

    const tasks = {
      total,
      byCategory: toCategoryCounts(byStatus, statuses),
      byPriority: toPriorityCounts(byPriority),
      overdue,
    }

    const throughput = toThroughput(weekStarts, completions)

    const cycleTime = toCycleTime(cycle)

    const analytics = { period, tasks, throughput, cycleTime, spentMinutes, sprints }

    return { analytics }
  }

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
      this.taskReportsService.getCountByAssignee(projectId, toLoadRange(period)),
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

  private async findSprints(
    projectId: string,
    isEnabled: boolean,
    timeZone: string,
  ): Promise<AnalyticsSprints | null> {
    if (!isEnabled) return null

    const [velocity, sprint] = await Promise.all([
      this.sprintChartsService.velocityOf(projectId),
      this.sprintsService.findActive(projectId),
    ])

    if (!sprint) return { velocity, active: null }

    const burndown = await this.sprintChartsService.burndownOf(
      projectId,
      sprint,
      timeZone,
    )

    const { id, number, name } = sprint

    return { velocity, active: { id, number, name, burndown } }
  }
}
