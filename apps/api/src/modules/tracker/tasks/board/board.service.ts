import { Injectable } from '@nestjs/common'
import {
  TASK_SPRINT_FILTER,
  type BoardQuery,
  type BoardResponse,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SprintsService } from '@modules/tracker/sprints'
import { StatusesService } from '@modules/tracker/statuses'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type Prisma } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import { toSprintWhere } from '../tasks-list.utils'
import { BOARD_CLOSED_DAYS, TASK_ORDER, TASK_SELECT } from '../tasks.constants'

@Injectable()
export class BoardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly statusesService: StatusesService,
    private readonly tasksReadService: TasksReadService,
    private readonly sprintsService: SprintsService,
  ) {}

  async board(
    context: WorkspaceContext,
    userId: string,
    key: string,
    query: BoardQuery,
  ): Promise<BoardResponse> {
    const { id: projectId, sprintsEnabled } =
      await this.projectAccessService.findVisible(context, userId, key)

    const closedSince = new Date(Date.now() - BOARD_CLOSED_DAYS * MS_PER_DAY)

    const sprintValues = await this.findSprintValues(
      projectId,
      sprintsEnabled,
      query,
    )

    const filters: Prisma.TaskWhereInput[] = [
      { OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }] },
    ]

    const sprintWhere = toSprintWhere(sprintValues)

    if (sprintWhere) filters.push(sprintWhere)

    const [statuses, rows] = await Promise.all([
      this.statusesService.findAll(projectId),
      this.prisma.db.task.findMany({
        where: { projectId, AND: filters },
        select: TASK_SELECT,
        orderBy: [...TASK_ORDER],
      }),
    ])

    const tasks = await this.tasksReadService.presentTasks(key, rows)

    return { statuses, tasks }
  }

  private async findSprintValues(
    projectId: string,
    sprintsEnabled: boolean,
    query: BoardQuery,
  ): Promise<readonly string[] | undefined> {
    if (query.sprint !== undefined) return query.sprint

    if (!sprintsEnabled) return undefined

    const hasActive = await this.sprintsService.hasActive(projectId)

    if (!hasActive) return undefined

    return [TASK_SPRINT_FILTER.ACTIVE]
  }
}
