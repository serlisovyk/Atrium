import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import { EventEmitter2 } from '@nestjs/event-emitter'
import {
  type CreateTimeEntryRequest,
  type PageQuery,
  type TimeEntriesResponse,
  type TimeEntryResponse,
  type UpdateTimeEntryRequest,
} from '@atrium/shared'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TimeEntriesService, type TimeEntryRow } from '@modules/tracker/time-entries'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { emitBusEvent } from '@common/events'
import { TASK_TIME_ENTRY_BUS_EVENT } from '@shared/constants'
import { TasksReadService } from '../tasks-read.service'
import { canMoveTask } from '../tasks-access.utils'
import { isUnchanged } from './task-time-entries.utils'
import {
  TIME_ENTRY_FORBIDDEN_MESSAGE,
  TIME_ENTRY_NOT_FOUND_MESSAGE,
} from './task-time-entries.constants'
import type {
  TaskTimeEntryChangedPayload,
  TaskTimeEntryDeletedPayload,
  TimeEntryTarget,
} from './task-time-entries.types'

@Injectable()
export class TaskTimeEntriesService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly eventEmitter: EventEmitter2,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly tasksReadService: TasksReadService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    { page, pageSize }: PageQuery,
  ): Promise<TimeEntriesResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const [rows, total] = await Promise.all([
      this.timeEntriesService.findPageOfTask(taskId, page, pageSize),
      this.timeEntriesService.findTotalOfTask(taskId),
    ])

    const entries = await this.timeEntriesService.presentMany(rows)

    return { entries, total, page, pageSize }
  }

  async create(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    body: CreateTimeEntryRequest,
  ): Promise<TimeEntryResponse> {
    const { projectId, taskId } = await this.findTargetForWrite(
      context,
      userId,
      key,
      number,
    )

    const row = await this.timeEntriesService.create(taskId, userId, body)

    const entry = await this.timeEntriesService.present(row)

    const event: TaskTimeEntryChangedPayload = { projectId, taskId, entry }

    await emitBusEvent(this.eventEmitter, TASK_TIME_ENTRY_BUS_EVENT.CREATED, event)

    return { entry }
  }

  async change(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    entryId: string,
    body: UpdateTimeEntryRequest,
  ): Promise<TimeEntryResponse> {
    const { projectId, taskId } = await this.findTargetForWrite(
      context,
      userId,
      key,
      number,
    )

    const prior = await this.findOwnEntry(taskId, entryId, userId)

    if (isUnchanged(prior, body)) {
      const unchanged = await this.timeEntriesService.present(prior)

      return { entry: unchanged }
    }

    const row = await this.timeEntriesService.change(taskId, entryId, userId, body)

    if (!row) throw new NotFoundException(TIME_ENTRY_NOT_FOUND_MESSAGE)

    const entry = await this.timeEntriesService.present(row)

    const event: TaskTimeEntryChangedPayload = { projectId, taskId, entry }

    await emitBusEvent(this.eventEmitter, TASK_TIME_ENTRY_BUS_EVENT.UPDATED, event)

    return { entry }
  }

  async remove(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
    entryId: string,
  ): Promise<void> {
    const { projectId, taskId } = await this.findTargetForWrite(
      context,
      userId,
      key,
      number,
    )

    await this.findOwnEntry(taskId, entryId, userId)

    const isRemoved = await this.timeEntriesService.remove(taskId, entryId, userId)

    if (!isRemoved) return

    const event: TaskTimeEntryDeletedPayload = { projectId, taskId, entryId }

    await emitBusEvent(this.eventEmitter, TASK_TIME_ENTRY_BUS_EVENT.DELETED, event)
  }

  private async findTargetForWrite(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<TimeEntryTarget> {
    const { id: projectId } = await this.projectAccessService.findForWrite(
      context,
      userId,
      key,
    )

    const task = await this.tasksReadService.findAccessRow(projectId, number)

    if (!canMoveTask(context.role, userId, task)) {
      throw new ForbiddenException(TIME_ENTRY_FORBIDDEN_MESSAGE)
    }

    return { projectId, taskId: task.id }
  }

  private async findOwnEntry(
    taskId: string,
    entryId: string,
    userId: string,
  ): Promise<TimeEntryRow> {
    const entry = await this.timeEntriesService.findInTask(taskId, entryId)

    if (!entry) throw new NotFoundException(TIME_ENTRY_NOT_FOUND_MESSAGE)

    if (entry.authorId !== userId) {
      throw new ForbiddenException(TIME_ENTRY_FORBIDDEN_MESSAGE)
    }

    return entry
  }
}
