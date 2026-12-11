import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common'
import {
  SOCKET_EVENT,
  type CreateTimeEntryRequest,
  type TaskFeedUser,
  type TimeEntriesResponse,
  type TimeEntry,
  type TimeEntryResponse,
  type UpdateTimeEntryRequest,
} from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { RealtimeService } from '@modules/realtime'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TimeEntriesService, type TimeEntryRow } from '@modules/tracker/time-entries'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { TasksReadService } from '../tasks-read.service'
import { canLogTime, isUnchanged, toTimeEntry } from './task-time-entries.utils'
import {
  TIME_ENTRY_FORBIDDEN_MESSAGE,
  TIME_ENTRY_NOT_FOUND_MESSAGE,
} from './task-time-entries.constants'
import type { TimeEntryTarget } from './task-time-entries.types'

@Injectable()
export class TaskTimeEntriesService {
  constructor(
    private readonly projectAccessService: ProjectAccessService,
    private readonly realtimeService: RealtimeService,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly tasksReadService: TasksReadService,
    private readonly usersService: UsersService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<TimeEntriesResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const taskId = await this.tasksReadService.findId(projectId, number)

    const rows = await this.timeEntriesService.findByTask(taskId)

    const authors = await this.findAuthors(rows)

    const entries = rows.map((row) =>
      toTimeEntry(row, authors.get(row.authorId) ?? null),
    )

    return { entries }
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

    const entry = await this.present(row)

    this.realtimeService.publishToProject(
      projectId,
      SOCKET_EVENT.TIME_ENTRY_CREATED,
      { projectId, taskId, entry },
    )

    return { entry }
  }

  async update(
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
      const unchanged = await this.present(prior)

      return { entry: unchanged }
    }

    const row = await this.timeEntriesService.update(taskId, entryId, userId, body)

    if (!row) throw new NotFoundException(TIME_ENTRY_NOT_FOUND_MESSAGE)

    const entry = await this.present(row)

    this.realtimeService.publishToProject(
      projectId,
      SOCKET_EVENT.TIME_ENTRY_UPDATED,
      { projectId, taskId, entry },
    )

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

    this.realtimeService.publishToProject(
      projectId,
      SOCKET_EVENT.TIME_ENTRY_DELETED,
      { projectId, taskId, entryId },
    )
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

    if (!canLogTime(context.role, userId, task)) {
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

  private async present(row: TimeEntryRow): Promise<TimeEntry> {
    const authors = await this.findAuthors([row])

    return toTimeEntry(row, authors.get(row.authorId) ?? null)
  }

  private async findAuthors(
    rows: readonly TimeEntryRow[],
  ): Promise<ReadonlyMap<string, TaskFeedUser>> {
    const authorIds = [...new Set(rows.map(({ authorId }) => authorId))]

    const users = await this.usersService.findSummariesByIds(authorIds)

    return new Map(users.map(({ id, name }) => [id, { id, name }]))
  }
}
