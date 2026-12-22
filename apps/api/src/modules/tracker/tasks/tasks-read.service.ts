import { Injectable, NotFoundException } from '@nestjs/common'
import {
  type Task,
  type TaskDetailResponse,
  type TasksQuery,
  type TasksResponse,
  type TaskWithWatch,
} from '@atrium/shared'
import { SavedService } from '@modules/activity/saved'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { TASK_NOT_FOUND_MESSAGE } from '@shared/constants'
import { TasksRepository } from './tasks.repository'
import { parseTaskKey, toSpentByTask, toTask, toTaskWithWatch } from './tasks.utils'
import { NO_SPENT, NO_SUBTASKS, SUBTASKS_LISTED_MAX } from './tasks.constants'
import type {
  SubtaskProgress,
  TaskSpent,
  KeyedTaskRow,
  TaskAccessRow,
  TaskHistoryRow,
  TaskNotificationRow,
  TaskRefRow,
  TaskExtras,
  TaskRow,
  TaskTarget,
} from './tasks.types'
import { TaskLinksService } from './links'
import { NOT_WATCHED, TaskWatchersService, type TaskWatchState } from './watchers'

@Injectable()
export class TasksReadService {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly projectAccessService: ProjectAccessService,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly taskLinksService: TaskLinksService,
    private readonly savedService: SavedService,
    private readonly taskWatchersService: TaskWatchersService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
    query: TasksQuery,
  ): Promise<TasksResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const scope = { projectId, key, userId }

    const [rows, total] = await Promise.all([
      this.tasksRepository.selectListed(scope, query),
      this.tasksRepository.countListed(scope, query),
    ])

    const taskIds = rows.map(({ id }) => id)

    const [presented, savedIds, watchStates] = await Promise.all([
      this.presentTasks(key, rows),
      this.savedService.findSavedTaskIds(userId, taskIds),
      this.taskWatchersService.findStates(userId, taskIds),
    ])

    const tasks = presented.map((task) =>
      this.toWatched(task, savedIds, watchStates),
    )

    return { tasks, total }
  }

  async open(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<TaskDetailResponse> {
    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      key,
    )

    const row = await this.tasksRepository.selectByNumber(projectId, number)

    if (!row) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    const [task, links, savedIds, watchStates] = await Promise.all([
      this.presentTask(key, row),
      this.taskLinksService.findOfTask(context, userId, row.id),
      this.savedService.findSavedTaskIds(userId, [row.id]),
      this.taskWatchersService.findStates(userId, [row.id]),
    ])

    return {
      task: this.toWatched(task, savedIds, watchStates),
      links,
    }
  }

  async findSubtasks(key: string, parentId: string): Promise<Task[]> {
    const rows = await this.tasksRepository.selectSubtasks(
      parentId,
      SUBTASKS_LISTED_MAX,
    )

    return this.presentTasks(key, rows)
  }

  async findByKey(
    context: WorkspaceContext,
    userId: string,
    taskKey: string,
  ): Promise<TaskTarget> {
    const { projectKey, number } = parseTaskKey(taskKey)

    const { id: projectId } = await this.projectAccessService.findVisible(
      context,
      userId,
      projectKey,
    )

    const id = await this.findId(projectId, number)

    return { id, projectId, projectKey }
  }

  findRefs(
    context: WorkspaceContext,
    userId: string,
    taskIds: readonly string[],
  ): Promise<TaskRefRow[]> {
    if (taskIds.length === 0) return Promise.resolve([])

    return this.tasksRepository.selectVisibleRefs(context, userId, taskIds)
  }

  async findId(projectId: string, number: number): Promise<string> {
    const task = await this.tasksRepository.selectIdByNumber(projectId, number)

    if (!task) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return task.id
  }

  async holdId(projectId: string, number: number): Promise<string> {
    const [task] = await this.tasksRepository.lockByNumber(projectId, number)

    if (!task) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return task.id
  }

  findNotificationTarget(taskId: string): Promise<TaskNotificationRow | null> {
    return this.tasksRepository.selectNotificationTarget(taskId)
  }

  async findAccessRow(projectId: string, number: number): Promise<TaskAccessRow> {
    const task = await this.tasksRepository.selectAccessByNumber(projectId, number)

    if (!task) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return task
  }

  async findPrior(projectId: string, taskId: string): Promise<TaskHistoryRow> {
    const prior = await this.tasksRepository.selectHistoryRow(projectId, taskId)

    if (!prior) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return prior
  }

  async presentTask(key: string, row: TaskRow): Promise<Task> {
    const [progress, spent, blockedIds] = await Promise.all([
      this.findProgress([row.id]),
      this.findSpent([row.id]),
      this.taskLinksService.findBlockedIds([row.id]),
    ])

    return this.toPresented(key, row, { progress, spent, blockedIds })
  }

  async markForCaller(userId: string, task: Task): Promise<TaskWithWatch> {
    const [savedIds, watchStates] = await Promise.all([
      this.savedService.findSavedTaskIds(userId, [task.id]),
      this.taskWatchersService.findStates(userId, [task.id]),
    ])

    return this.toWatched(task, savedIds, watchStates)
  }

  async markNew(userId: string, task: Task): Promise<TaskWithWatch> {
    const watchStates = await this.taskWatchersService.findStates(userId, [task.id])

    return toTaskWithWatch(task, false, watchStates.get(task.id) ?? NOT_WATCHED)
  }

  async presentInProject(
    key: string,
    projectId: string,
    taskId: string,
  ): Promise<Task | null> {
    const row = await this.tasksRepository.selectInProject(projectId, taskId)

    if (!row) return null

    return this.presentTask(key, row)
  }

  presentTasks(key: string, rows: readonly TaskRow[]): Promise<Task[]> {
    return this.presentKeyed(rows.map((row) => ({ key, row })))
  }

  async presentKeyed(entries: readonly KeyedTaskRow[]): Promise<Task[]> {
    const taskIds = entries.map(({ row }) => row.id)

    const [progress, spent, blockedIds] = await Promise.all([
      this.findProgress(taskIds),
      this.findSpent(taskIds),
      this.taskLinksService.findBlockedIds(taskIds),
    ])

    return entries.map(({ key, row }) =>
      this.toPresented(key, row, { progress, spent, blockedIds }),
    )
  }

  private toWatched(
    task: Task,
    savedIds: ReadonlySet<string>,
    watchStates: ReadonlyMap<string, TaskWatchState>,
  ): TaskWithWatch {
    return toTaskWithWatch(
      task,
      savedIds.has(task.id),
      watchStates.get(task.id) ?? NOT_WATCHED,
    )
  }

  private toPresented(key: string, row: TaskRow, extras: TaskExtras): Task {
    const { progress, spent, blockedIds } = extras

    return toTask(
      row,
      key,
      progress.get(row.id) ?? NO_SUBTASKS,
      spent.get(row.id) ?? NO_SPENT,
      blockedIds.has(row.id),
    )
  }

  private async findSpent(
    taskIds: readonly string[],
  ): Promise<ReadonlyMap<string, TaskSpent>> {
    if (taskIds.length === 0) return new Map()

    const subtasks = await this.tasksRepository.selectSubtaskLinks(taskIds)

    const sums = await this.timeEntriesService.sumByTasks([
      ...taskIds,
      ...subtasks.map(({ id }) => id),
    ])

    return toSpentByTask(taskIds, subtasks, sums)
  }

  private async findProgress(
    parentIds: readonly string[],
  ): Promise<ReadonlyMap<string, SubtaskProgress>> {
    const progress = new Map<string, SubtaskProgress>()

    if (parentIds.length === 0) return progress

    const [totals, doneCounts] = await Promise.all([
      this.tasksRepository.countSubtasksByParent(parentIds),
      this.tasksRepository.countDoneSubtasksByParent(parentIds),
    ])

    const doneByParent = new Map(
      doneCounts.map(({ parentId, count }) => [parentId, count]),
    )

    for (const { parentId, count } of totals) {
      if (parentId === null) continue

      progress.set(parentId, {
        done: doneByParent.get(parentId) ?? 0,
        total: count,
      })
    }

    return progress
  }
}
