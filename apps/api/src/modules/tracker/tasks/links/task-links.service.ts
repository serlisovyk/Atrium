import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  TASK_LINK_TYPE,
  TASK_LINKS_MAX,
  type TaskLinks,
} from '@atrium/shared'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { isUniqueConstraintError } from '@common/prisma'
import { TaskLinksRepository } from './task-links.repository'
import { toLinkEnds, toTaskLinks } from './task-links.utils'
import {
  TASK_LINK_CYCLE_MESSAGE,
  TASK_LINK_EXISTS_MESSAGE,
  TASK_LINK_NOT_FOUND_MESSAGE,
  TASK_LINKS_LIMIT_MESSAGE,
} from './task-links.constants'
import type { NewTaskLink, TaskLinkRow, TaskLinkViewRow } from './task-links.types'

@Injectable()
export class TaskLinksService {
  constructor(private readonly taskLinksRepository: TaskLinksRepository) {}

  async create(link: NewTaskLink): Promise<TaskLinkRow> {
    const { type, sourceTaskId, targetTaskId, createdById } = link

    await this.assertUnderLimit(sourceTaskId, targetTaskId)

    if (type === TASK_LINK_TYPE.BLOCKS) {
      await this.assertNoCycle(sourceTaskId, targetTaskId)
    }

    try {
      return await this.taskLinksRepository.insert({
        type,
        createdById,
        ...toLinkEnds(type, sourceTaskId, targetTaskId),
      })
    } catch (error) {
      if (!isUniqueConstraintError(error)) throw error

      throw new ConflictException({
        message: TASK_LINK_EXISTS_MESSAGE,
        details: { taskKey: FIELD_ERROR_CODE.ALREADY_LINKED },
      })
    }
  }

  async remove(linkId: string): Promise<void> {
    await this.taskLinksRepository.deleteById(linkId)
  }

  async findOne(
    context: WorkspaceContext,
    userId: string,
    taskId: string,
    linkId: string,
  ): Promise<TaskLinkViewRow> {
    const link = await this.taskLinksRepository.selectReadable(
      context,
      userId,
      taskId,
      linkId,
    )

    if (!link) throw new NotFoundException(TASK_LINK_NOT_FOUND_MESSAGE)

    return link
  }

  async findOfTask(
    context: WorkspaceContext,
    userId: string,
    taskId: string,
  ): Promise<TaskLinks> {
    const rows = await this.taskLinksRepository.selectReadableOfTask(
      context,
      userId,
      taskId,
    )

    return toTaskLinks(taskId, rows)
  }

  async findBlockedIds(taskIds: readonly string[]): Promise<Set<string>> {
    if (taskIds.length === 0) return new Set()

    const rows = await this.taskLinksRepository.selectBlockingOpenTasks(taskIds)

    return new Set(rows.map(({ toTaskId }) => toTaskId))
  }

  private async assertNoCycle(
    sourceTaskId: string,
    targetTaskId: string,
  ): Promise<void> {
    const isReachable = await this.taskLinksRepository.existsReachable(
      targetTaskId,
      sourceTaskId,
    )

    if (!isReachable) return

    throw new UnprocessableEntityException({
      message: TASK_LINK_CYCLE_MESSAGE,
      details: { taskKey: FIELD_ERROR_CODE.LINK_CYCLE },
    })
  }

  private async assertUnderLimit(
    sourceTaskId: string,
    targetTaskId: string,
  ): Promise<void> {
    const [sourceCount, targetCount] = await Promise.all([
      this.taskLinksRepository.countOfTask(sourceTaskId),
      this.taskLinksRepository.countOfTask(targetTaskId),
    ])

    if (Math.max(sourceCount, targetCount) < TASK_LINKS_MAX) return

    throw new ConflictException({
      message: TASK_LINKS_LIMIT_MESSAGE,
      code: ERROR_CODE.TASK_LINKS_LIMIT,
    })
  }
}
