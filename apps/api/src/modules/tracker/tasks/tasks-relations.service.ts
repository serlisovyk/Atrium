import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common'
import { ERROR_CODE, FIELD_ERROR_CODE, type StatusCategory } from '@atrium/shared'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { SprintsService, type SprintsProject } from '@modules/tracker/sprints'
import { StatusesService, type NewTaskStatus } from '@modules/tracker/statuses'
import type { Prisma, DbClient } from '@common/prisma'
import {
  INVALID_ASSIGNEE_MESSAGE,
  INVALID_PARENT_MESSAGE,
  LABELS_INVALID_MESSAGE,
  NO_OPEN_STATUS_MESSAGE,
  STATUS_INVALID_MESSAGE,
  SUBTASK_POINTS_MESSAGE,
  SUBTASK_SPRINT_MESSAGE,
} from './tasks.constants'

@Injectable()
export class TasksRelationsService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly statusesService: StatusesService,
    private readonly labelsService: LabelsService,
    private readonly sprintsService: SprintsService,
  ) {}

  async findStatusCategory(
    projectId: string,
    statusId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<StatusCategory> {
    const category = await this.statusesService.findCategory(
      projectId,
      statusId,
      transaction,
    )

    if (category) return category

    throw new BadRequestException({
      message: STATUS_INVALID_MESSAGE,
      details: { statusId: FIELD_ERROR_CODE.INVALID },
    })
  }

  async replaceLabels(
    projectId: string,
    taskId: string,
    labelIds: readonly string[],
    transaction: Prisma.TransactionClient,
  ): Promise<string[]> {
    const uniqueIds = [...new Set(labelIds)]

    const areKnown = await this.labelsService.areInProject(
      projectId,
      uniqueIds,
      transaction,
    )

    if (!areKnown) {
      throw new BadRequestException({
        message: LABELS_INVALID_MESSAGE,
        details: { labelIds: FIELD_ERROR_CODE.INVALID },
      })
    }

    await this.labelsService.replaceTaskLabels(taskId, uniqueIds, transaction)

    return uniqueIds
  }

  async addLabels(
    projectId: string,
    taskId: string,
    labelIds: readonly string[],
    transaction: Prisma.TransactionClient,
  ): Promise<{ labelId: string }[]> {
    if (labelIds.length === 0) return []

    const savedIds = await this.replaceLabels(
      projectId,
      taskId,
      labelIds,
      transaction,
    )

    return savedIds.map((labelId) => ({ labelId }))
  }

  async findInitialStatus(
    projectId: string,
    statusId: string | undefined,
    transaction: Prisma.TransactionClient,
  ): Promise<NewTaskStatus> {
    if (!statusId) return this.findNewTaskStatus(projectId, transaction)

    const category = await this.findStatusCategory(projectId, statusId, transaction)

    return { statusId, category }
  }

  async findNewTaskStatus(
    projectId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<NewTaskStatus> {
    const newTaskStatus = await this.statusesService.findNewTaskStatus(
      projectId,
      transaction,
    )

    if (newTaskStatus) return newTaskStatus

    throw new ConflictException({
      message: NO_OPEN_STATUS_MESSAGE,
      code: ERROR_CODE.STATUS_REQUIRED,
    })
  }

  assertPointsFit(
    points: number | null | undefined,
    parentId: string | null | undefined,
  ): void {
    if (points === null || points === undefined || !parentId) return

    throw new UnprocessableEntityException({
      message: SUBTASK_POINTS_MESSAGE,
      code: ERROR_CODE.NOT_FOR_SUBTASK,
    })
  }

  async assertSprint(
    project: SprintsProject,
    sprintId: string | null | undefined,
    parentId: string | null | undefined,
  ): Promise<void> {
    if (sprintId === null || sprintId === undefined) return

    if (parentId) {
      throw new UnprocessableEntityException({
        message: SUBTASK_SPRINT_MESSAGE,
        code: ERROR_CODE.NOT_FOR_SUBTASK,
      })
    }

    await this.sprintsService.assertAssignable(project, sprintId)
  }

  async resolveSprintId(
    client: DbClient<'task'>,
    sprintId: string | null | undefined,
    parentId: string | null | undefined,
  ): Promise<string | null | undefined> {
    if (!parentId) return sprintId

    const parent = await client.task.findUnique({
      where: { id: parentId },
      select: { sprintId: true },
    })

    return parent?.sprintId ?? null
  }

  async assertAssignee(projectId: string, assigneeId: string): Promise<void> {
    const canSeeProject = await this.projectAccessService.canSee(
      assigneeId,
      projectId,
    )

    if (canSeeProject) return

    throw new UnprocessableEntityException({
      message: INVALID_ASSIGNEE_MESSAGE,
      code: ERROR_CODE.INVALID_ASSIGNEE,
    })
  }

  async assertParent(
    client: DbClient<'task'>,
    projectId: string,
    parentId: string,
    taskId?: string,
  ): Promise<void> {
    const parentTask = await client.task.findFirst({
      where: { id: parentId, projectId },
      select: { parentId: true },
    })

    const subtaskCount = await this.countSubtasks(client, taskId)

    const isTopLevel = parentTask?.parentId === null
    const isOwnParent = parentId === taskId

    if (isTopLevel && !isOwnParent && subtaskCount === 0) return

    throw new UnprocessableEntityException({
      message: INVALID_PARENT_MESSAGE,
      code: ERROR_CODE.INVALID_PARENT,
    })
  }

  private async countSubtasks(
    client: DbClient<'task'>,
    taskId?: string,
  ): Promise<number> {
    if (taskId === undefined) return 0

    return client.task.count({ where: { parentId: taskId } })
  }
}
