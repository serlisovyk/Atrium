import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import { FIELD_ERROR_CODE } from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TaskCascadeService } from '@modules/tracker/tasks/cascade'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { PrismaService } from '@common/prisma'
import { STATUS_BUS_EVENT } from '@shared/constants'
import { StatusesService } from './statuses.service'
import { StatusesRepository } from './statuses.repository'
import {
  MOVE_TO_INVALID_MESSAGE,
  MOVE_TO_REQUIRED_MESSAGE,
  STATUS_NOT_FOUND_MESSAGE,
} from './statuses.constants'
import type { MoveTarget, StatusDeletedPayload } from './statuses.types'

@Injectable()
export class StatusesRemovalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly statusesRepository: StatusesRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly taskCascadeService: TaskCascadeService,
    private readonly eventEmitter: EventEmitter2,
    private readonly statusesService: StatusesService,
  ) {}

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    id: string,
    moveTo: string | undefined,
  ): Promise<void> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const movedCount = await this.prisma.runTransaction(async () => {
      const currentStatus = await this.statusesRepository.selectMoveTarget(
        projectId,
        id,
      )

      if (!currentStatus) throw new NotFoundException(STATUS_NOT_FOUND_MESSAGE)

      const targetStatus = await this.findMoveTarget(projectId, id, moveTo)

      await this.statusesService.assertRequiredStatuses(projectId, id, null)

      const taskIds = await this.taskCascadeService.findIdsInStatus(id)

      const holdsTasks =
        taskIds.length > 0 || (await this.taskCascadeService.hasTrashedInStatus(id))

      if (holdsTasks) {
        await this.moveTasks(taskIds, currentStatus, targetStatus, userId)
      }

      await this.statusesRepository.delete(id, projectId)

      return taskIds.length
    })

    const event: StatusDeletedPayload = {
      projectId,
      statusId: id,
      moveTo: moveTo ?? null,
      movedCount,
    }

    await emitBusEvent(this.eventEmitter, STATUS_BUS_EVENT.DELETED, event)
  }

  private async moveTasks(
    taskIds: readonly string[],
    source: MoveTarget,
    targetStatus: MoveTarget | null,
    actorId: string,
  ): Promise<void> {
    if (!targetStatus) {
      throw new BadRequestException({
        message: MOVE_TO_REQUIRED_MESSAGE,
        details: { moveTo: FIELD_ERROR_CODE.REQUIRED },
      })
    }

    await this.taskCascadeService.moveToStatus(
      taskIds,
      source,
      targetStatus,
      actorId,
    )
  }

  private async findMoveTarget(
    projectId: string,
    id: string,
    moveTo: string | undefined,
  ): Promise<MoveTarget | null> {
    if (moveTo === undefined) return null

    const targetStatus = await this.findOtherStatus(projectId, id, moveTo)

    if (targetStatus) return targetStatus

    throw new BadRequestException({
      message: MOVE_TO_INVALID_MESSAGE,
      details: { moveTo: FIELD_ERROR_CODE.INVALID },
    })
  }

  private async findOtherStatus(
    projectId: string,
    id: string,
    otherId: string,
  ): Promise<MoveTarget | null> {
    if (otherId === id) return null

    return this.statusesRepository.selectMoveTarget(projectId, otherId)
  }
}
