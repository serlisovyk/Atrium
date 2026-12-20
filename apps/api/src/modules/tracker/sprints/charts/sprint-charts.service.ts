import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import {
  ERROR_CODE,
  SPRINT_STATE,
  SPRINT_VELOCITY_MAX,
  type BurndownQuery,
  type Burndown,
  type BurndownResponse,
  type VelocityResponse,
  type VelocitySprint,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SprintsService } from '@modules/tracker/sprints'
import { TaskReportsService } from '@modules/tracker/tasks'
import { TaskHistoryService } from '@modules/tracker/tasks/history'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { SPRINT_NOT_FOUND_MESSAGE, SPRINT_STATE_MESSAGE } from '../sprints.constants'
import type { SprintRow } from '../sprints.types'
import { toBurndown, toVelocitySprint } from './sprint-charts.utils'

@Injectable()
export class SprintChartsService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly sprintsService: SprintsService,
    private readonly taskReportsService: TaskReportsService,
    private readonly taskHistoryService: TaskHistoryService,
  ) {}

  async velocity(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<VelocityResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const sprints = await this.velocityOf(projectId)

    return { sprints }
  }

  async velocityOf(projectId: string): Promise<VelocitySprint[]> {
    const rows = await this.sprintsService.findLatestCompleted(
      projectId,
      SPRINT_VELOCITY_MAX,
    )

    return rows.map(toVelocitySprint).toReversed()
  }

  async burndown(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    query: BurndownQuery,
  ): Promise<BurndownResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const sprint = await this.sprintsService.findOne(projectId, id)

    if (!sprint) throw new NotFoundException(SPRINT_NOT_FOUND_MESSAGE)

    if (sprint.state === SPRINT_STATE.PLANNED) {
      throw new ConflictException({
        message: SPRINT_STATE_MESSAGE,
        code: ERROR_CODE.SPRINT_STATE,
      })
    }

    const burndown = await this.burndownOf(projectId, sprint, query.timeZone)

    return { burndown }
  }

  async burndownOf(
    projectId: string,
    sprint: SprintRow,
    timeZone: string,
  ): Promise<Burndown> {
    const sprintTaskIds = await this.taskHistoryService.findSprintTaskIds(sprint.id)

    const tasks = await this.taskReportsService.findChartTasks(
      projectId,
      sprint.id,
      sprintTaskIds,
    )

    const events = await this.taskHistoryService.findChartEvents(
      tasks.map((task) => task.id),
    )

    return toBurndown({ sprint, tasks, events, timeZone, now: new Date() })
  }
}
