import { Injectable } from '@nestjs/common'
import type { MyTask, MyTasksResponse } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { MS_PER_DAY } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import { BOARD_CLOSED_DAYS, TASK_SELECT } from '../tasks.constants'
import { sortMyTasks } from './my-tasks.utils'

@Injectable()
export class MyTasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly statusesService: StatusesService,
    private readonly tasksReadService: TasksReadService,
  ) {}

  async list(context: WorkspaceContext, userId: string): Promise<MyTasksResponse> {
    const projects = await this.projectAccessService.findVisibleActive(
      context,
      userId,
    )

    const statuses = await this.statusesService.findOfProjects(
      projects.map(({ id }) => id),
    )

    const statusById = new Map(statuses.map((status) => [status.id, status]))

    const closedSince = new Date(Date.now() - BOARD_CLOSED_DAYS * MS_PER_DAY)

    const perProject = await Promise.all(
      projects.map(async (project) => {
        const rows = await this.prisma.db.task.findMany({
          where: {
            projectId: project.id,
            assigneeId: userId,
            OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }],
          },
          select: TASK_SELECT,
        })

        const tasks = await this.tasksReadService.presentTasks(project.key, rows)

        return tasks.flatMap((task): MyTask[] => {
          const status = statusById.get(task.statusId)

          if (!status) return []

          return [
            { task, project: { key: project.key, name: project.name }, status },
          ]
        })
      }),
    )

    return { tasks: sortMyTasks(perProject.flat()) }
  }
}
