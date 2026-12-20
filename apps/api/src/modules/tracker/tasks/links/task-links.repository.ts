import { Injectable } from '@nestjs/common'
import { TASK_LINK_TYPE } from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { ACTIVE_TASK } from '../active'
import { selectBlocksPath } from './task-links.sql'
import { toReadableWhere } from './task-links.utils'
import {
  TASK_LINK_ORDER,
  TASK_LINK_SELECT,
  TASK_LINK_VIEW_SELECT,
  TASK_LINK_TARGET_SELECT,
} from './task-links.constants'
import type {
  NewTaskLinkData,
  TaskLinkRow,
  TaskLinkTargetRow,
  TaskLinkViewRow,
  TaskPathRow,
} from './task-links.types'

@Injectable()
export class TaskLinksRepository {
  constructor(private readonly prisma: PrismaService) {}

  insert(data: NewTaskLinkData): Promise<TaskLinkRow> {
    return this.prisma.db.taskLink.create({ data, select: TASK_LINK_SELECT })
  }

  countOfTask(taskId: string): Promise<number> {
    return this.prisma.db.taskLink.count({
      where: { OR: [{ fromTaskId: taskId }, { toTaskId: taskId }] },
    })
  }

  async deleteById(linkId: string): Promise<void> {
    await this.prisma.db.taskLink.deleteMany({ where: { id: linkId } })
  }

  selectReadable(
    context: WorkspaceContext,
    userId: string,
    taskId: string,
    linkId: string,
  ): Promise<TaskLinkViewRow | null> {
    return this.prisma.db.taskLink.findFirst({
      where: { id: linkId, ...toReadableWhere(context, userId, taskId) },
      select: TASK_LINK_VIEW_SELECT,
    })
  }

  selectReadableOfTask(
    context: WorkspaceContext,
    userId: string,
    taskId: string,
  ): Promise<TaskLinkViewRow[]> {
    return this.prisma.db.taskLink.findMany({
      where: toReadableWhere(context, userId, taskId),
      select: TASK_LINK_VIEW_SELECT,
      orderBy: [...TASK_LINK_ORDER],
    })
  }

  selectBlockingOpenTasks(taskIds: readonly string[]): Promise<TaskLinkTargetRow[]> {
    return this.prisma.db.taskLink.findMany({
      where: {
        type: TASK_LINK_TYPE.BLOCKS,
        toTaskId: { in: [...taskIds] },
        from: { closedAt: null, ...ACTIVE_TASK },
      },
      select: TASK_LINK_TARGET_SELECT,
    })
  }

  async existsReachable(fromTaskId: string, toTaskId: string): Promise<boolean> {
    const [path] = await this.prisma.db.$queryRaw<TaskPathRow[]>(
      selectBlocksPath(fromTaskId, toTaskId),
    )

    return path?.isReachable ?? false
  }
}
