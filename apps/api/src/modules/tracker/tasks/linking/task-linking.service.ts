import {
  ForbiddenException,
  Injectable,
  UnprocessableEntityException,
} from '@nestjs/common'
import {
  FIELD_ERROR_CODE,
  TASK_EVENT_TYPE,
  type CreateTaskLinkRequest,
  type TaskLinksResponse,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type Prisma } from '@common/prisma'
import { TasksEventsService } from '../tasks-events.service'
import { TasksReadService } from '../tasks-read.service'
import type { TaskAccessRow } from '../tasks.types'
import { TaskHistoryService } from '../history'
import { TaskLinksService, type TaskLinkRow } from '../links'
import { canLinkTasks, toLinkEvents } from './task-linking.utils'
import {
  TASK_LINK_FORBIDDEN_MESSAGE,
  TASK_LINK_SAME_TASK_MESSAGE,
} from './task-linking.constants'
import type { LinkEventType } from './task-linking.types'

@Injectable()
export class TaskLinkingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly tasksReadService: TasksReadService,
    private readonly tasksEventsService: TasksEventsService,
    private readonly taskLinksService: TaskLinksService,
    private readonly taskHistoryService: TaskHistoryService,
  ) {}

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    request: CreateTaskLinkRequest,
  ): Promise<TaskLinksResponse> {
    const { type, taskKey } = request

    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const source = await this.tasksReadService.findAccessRow(project.id, number)

    const target = await this.tasksReadService.findByKey(context, userId, taskKey)

    if (target.id === source.id) {
      throw new UnprocessableEntityException({
        message: TASK_LINK_SAME_TASK_MESSAGE,
        details: { taskKey: FIELD_ERROR_CODE.SAME_TASK },
      })
    }

    this.assertMayLink(context, userId, source, project.id === target.projectId)

    if (target.projectId !== project.id) {
      await this.projectAccessService.assertActive(target.projectId)
    }

    await this.prisma.$transaction(async (transaction) => {
      const link = await this.taskLinksService.create(
        {
          type,
          sourceTaskId: source.id,
          targetTaskId: target.id,
          createdById: userId,
        },
        transaction,
      )

      await this.recordLink(TASK_EVENT_TYPE.LINK_ADDED, link, userId, transaction)
    })

    await this.tasksEventsService.publishTask(key, project.id, source.id)

    await this.tasksEventsService.publishTask(
      target.projectKey,
      target.projectId,
      target.id,
    )

    const links = await this.taskLinksService.findOfTask(context, userId, source.id)

    return { links }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    linkId: string,
  ): Promise<void> {
    const project = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const source = await this.tasksReadService.findAccessRow(project.id, number)

    const view = await this.taskLinksService.findOne(
      context,
      userId,
      source.id,
      linkId,
    )

    const isFromEnd = view.fromTaskId === source.id

    const other = isFromEnd ? view.to : view.from

    const otherId = isFromEnd ? view.toTaskId : view.fromTaskId

    this.assertMayLink(context, userId, source, project.id === other.projectId)

    if (other.projectId !== project.id) {
      await this.projectAccessService.assertActive(other.projectId)
    }

    await this.prisma.$transaction(async (transaction) => {
      await this.taskLinksService.remove(linkId, transaction)

      await this.recordLink(TASK_EVENT_TYPE.LINK_REMOVED, view, userId, transaction)
    })

    await this.tasksEventsService.publishTask(key, project.id, source.id)

    await this.tasksEventsService.publishTask(
      other.project.key,
      other.projectId,
      otherId,
    )
  }

  private assertMayLink(
    context: WorkspaceContext,
    userId: string,
    task: TaskAccessRow,
    isSameProject: boolean,
  ): void {
    if (canLinkTasks(context.role, userId, task, isSameProject)) return

    throw new ForbiddenException(TASK_LINK_FORBIDDEN_MESSAGE)
  }

  private recordLink(
    type: LinkEventType,
    link: TaskLinkRow,
    actorId: string,
    transaction: Prisma.TransactionClient,
  ): Promise<void> {
    return this.taskHistoryService.record(
      toLinkEvents(type, link, actorId),
      transaction,
    )
  }
}
