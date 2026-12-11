import { Injectable } from '@nestjs/common'
import { SOCKET_EVENT } from '@atrium/shared'
import { RealtimeService } from '@modules/realtime'
import { PrismaService } from '@common/prisma'
import { TasksReadService } from './tasks-read.service'
import { TASK_SELECT } from './tasks.constants'

@Injectable()
export class TasksEventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtimeService: RealtimeService,
    private readonly tasksReadService: TasksReadService,
  ) {}

  async publishParents(
    key: string,
    projectId: string,
    parentIds: readonly (string | null)[],
  ): Promise<void> {
    for (const parentId of new Set(parentIds)) {
      if (parentId === null) continue

      const row = await this.prisma.task.findFirst({
        where: { id: parentId, projectId },
        select: TASK_SELECT,
      })

      if (!row) continue

      const task = await this.tasksReadService.presentTask(key, row)

      this.realtimeService.publishToProject(projectId, SOCKET_EVENT.TASK_UPDATED, {
        projectId,
        task,
      })
    }
  }
}
