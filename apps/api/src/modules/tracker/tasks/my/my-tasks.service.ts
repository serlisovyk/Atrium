import { Injectable } from '@nestjs/common'
import type { MyTask, MyTasksResponse } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { MS_PER_DAY } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import { TasksRepository } from '../tasks.repository'
import { BOARD_CLOSED_DAYS } from '../tasks.constants'
import { sortMyTasks } from './my-tasks.utils'

@Injectable()
export class MyTasksService {
  constructor(
    private readonly tasksRepository: TasksRepository,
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

    const projectById = new Map(projects.map((project) => [project.id, project]))

    const rows = await this.tasksRepository.selectAssignedInProjects(
      [...projectById.keys()],
      userId,
      closedSince,
    )

    const keyed = rows.flatMap(({ projectId, ...row }) => {
      const project = projectById.get(projectId)

      if (!project) return []

      return [{ project, key: project.key, row }]
    })

    const presented = await this.tasksReadService.presentKeyed(keyed)

    const myTasks = presented.flatMap((task, index): MyTask[] => {
      const status = statusById.get(task.statusId)

      const project = keyed[index]?.project

      if (!status || !project) return []

      return [{ task, project: { key: project.key, name: project.name }, status }]
    })

    return { tasks: sortMyTasks(myTasks) }
  }
}
