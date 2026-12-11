import { Injectable } from '@nestjs/common'
import type { BoardResponse } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import { BOARD_CLOSED_DAYS, TASK_ORDER, TASK_SELECT } from '../tasks.constants'

@Injectable()
export class BoardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly statusesService: StatusesService,
    private readonly tasksReadService: TasksReadService,
  ) {}

  async board(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<BoardResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const closedSince = new Date(Date.now() - BOARD_CLOSED_DAYS * MS_PER_DAY)

    const [statuses, rows] = await Promise.all([
      this.statusesService.findAll(projectId),
      this.prisma.task.findMany({
        where: {
          projectId,
          OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }],
        },
        select: TASK_SELECT,
        orderBy: [...TASK_ORDER],
      }),
    ])

    const tasks = await this.tasksReadService.presentTasks(key, rows)

    return { statuses, tasks }
  }
}
