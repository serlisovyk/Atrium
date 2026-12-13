import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { FIELD_ERROR_CODE, TASK_LINK_TYPE, type TaskLinks } from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import {
  isUniqueConstraintError,
  PrismaService,
  type DbClient,
} from '@common/prisma'
import { toLinkEnds, toReadableWhere, toTaskLinks } from './task-links.utils'
import {
  TASK_LINK_CYCLE_MESSAGE,
  TASK_LINK_EXISTS_MESSAGE,
  TASK_LINK_NOT_FOUND_MESSAGE,
  TASK_LINK_ORDER,
  TASK_LINK_SELECT,
  TASK_LINK_VIEW_SELECT,
} from './task-links.constants'
import type {
  NewTaskLink,
  TaskLinkRow,
  TaskLinkViewRow,
  TaskPathRow,
} from './task-links.types'
import { selectBlocksPath } from './task-links.sql'

@Injectable()
export class TaskLinksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(
    link: NewTaskLink,
    client: DbClient<'taskLink' | '$queryRaw'> = this.prisma,
  ): Promise<TaskLinkRow> {
    const { type, sourceTaskId, targetTaskId, createdById } = link

    if (type === TASK_LINK_TYPE.BLOCKS) {
      await this.assertNoCycle(sourceTaskId, targetTaskId, client)
    }

    try {
      return await client.taskLink.create({
        data: { type, createdById, ...toLinkEnds(type, sourceTaskId, targetTaskId) },
        select: TASK_LINK_SELECT,
      })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: TASK_LINK_EXISTS_MESSAGE,
        details: { taskKey: FIELD_ERROR_CODE.ALREADY_LINKED },
      })
    }
  }

  async remove(
    linkId: string,
    client: DbClient<'taskLink'> = this.prisma,
  ): Promise<void> {
    await client.taskLink.deleteMany({ where: { id: linkId } })
  }

  async findOne(
    context: WorkspaceContext,
    userId: string,
    taskId: string,
    linkId: string,
  ): Promise<TaskLinkViewRow> {
    const link = await this.prisma.taskLink.findFirst({
      where: { id: linkId, ...toReadableWhere(context, userId, taskId) },
      select: TASK_LINK_VIEW_SELECT,
    })

    if (!link) throw new NotFoundException(TASK_LINK_NOT_FOUND_MESSAGE)

    return link
  }

  async findOfTask(
    context: WorkspaceContext,
    userId: string,
    taskId: string,
  ): Promise<TaskLinks> {
    const rows = await this.prisma.taskLink.findMany({
      where: toReadableWhere(context, userId, taskId),
      select: TASK_LINK_VIEW_SELECT,
      orderBy: [...TASK_LINK_ORDER],
    })

    return toTaskLinks(taskId, rows)
  }

  async findBlockedIds(taskIds: readonly string[]): Promise<Set<string>> {
    if (taskIds.length === 0) return new Set()

    const rows = await this.prisma.taskLink.findMany({
      where: {
        type: TASK_LINK_TYPE.BLOCKS,
        toTaskId: { in: [...taskIds] },
        from: { closedAt: null },
      },
      select: { toTaskId: true },
    })

    return new Set(rows.map(({ toTaskId }) => toTaskId))
  }

  private async assertNoCycle(
    sourceTaskId: string,
    targetTaskId: string,
    client: DbClient<'$queryRaw'>,
  ): Promise<void> {
    const [path] = await client.$queryRaw<TaskPathRow[]>(
      selectBlocksPath(targetTaskId, sourceTaskId),
    )

    if (!path?.isReachable) return

    throw new UnprocessableEntityException({
      message: TASK_LINK_CYCLE_MESSAGE,
      details: { taskKey: FIELD_ERROR_CODE.LINK_CYCLE },
    })
  }
}
