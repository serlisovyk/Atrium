import { Injectable, NotFoundException } from '@nestjs/common'
import {
  STATUS_CATEGORY,
  type Task,
  type TaskDetailResponse,
  type TasksQuery,
  type TasksResponse,
} from '@atrium/shared'
import {
  ProjectAccessService,
  toVisibleProjectsWhere,
} from '@modules/tracker/projects/access'
import { TimeEntriesService } from '@modules/tracker/time-entries'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { toPagination, toTaskListOrder, toTaskListWhere } from './tasks-list.utils'
import {
  parseTaskKey,
  toSpentByTask,
  toSprintTasksWhere,
  toTask,
} from './tasks.utils'
import {
  NO_SPENT,
  NO_SUBTASKS,
  SUBTASK_LINK_SELECT,
  TASK_ACCESS_SELECT,
  TASK_CHART_SELECT,
  TASK_HISTORY_SELECT,
  TASK_NOT_FOUND_MESSAGE,
  TASK_REF_SELECT,
  TASK_REPORT_SELECT,
  TASK_SELECT,
} from './tasks.constants'
import type {
  SubtaskLinkRow,
  SubtaskProgress,
  TaskSpent,
  TaskAccessRow,
  TaskChartRow,
  TaskHistoryRow,
  TaskRefRow,
  TaskReportRow,
  TaskRow,
  TaskTarget,
} from './tasks.types'
import { TaskLinksService } from './links'

@Injectable()
export class TasksReadService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectAccessService: ProjectAccessService,
    private readonly timeEntriesService: TimeEntriesService,
    private readonly taskLinksService: TaskLinksService,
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

    const { sort, direction, page, pageSize } = query

    const where = toTaskListWhere({ projectId, key, userId }, query)

    const pagination = toPagination(page, pageSize)

    const [rows, total] = await Promise.all([
      this.prisma.db.task.findMany({
        where,
        select: TASK_SELECT,
        orderBy: toTaskListOrder(sort, direction),
        ...pagination,
      }),
      this.prisma.db.task.count({ where }),
    ])

    const tasks = await this.presentTasks(key, rows)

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

    const row = await this.prisma.db.task.findFirst({
      where: { projectId, number },
      select: TASK_SELECT,
    })

    if (!row) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    const [task, links] = await Promise.all([
      this.presentTask(key, row),
      this.taskLinksService.findOfTask(context, userId, row.id),
    ])

    return { task, links }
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

    return this.prisma.db.task.findMany({
      where: {
        id: { in: [...taskIds] },
        project: toVisibleProjectsWhere(context, userId),
      },
      select: TASK_REF_SELECT,
    })
  }

  async findId(projectId: string, number: number): Promise<string> {
    const task = await this.prisma.db.task.findFirst({
      where: { projectId, number },
      select: { id: true },
    })

    if (!task) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return task.id
  }

  async findAccessRow(projectId: string, number: number): Promise<TaskAccessRow> {
    const task = await this.prisma.db.task.findFirst({
      where: { projectId, number },
      select: TASK_ACCESS_SELECT,
    })

    if (!task) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return task
  }

  async findPrior(projectId: string, taskId: string): Promise<TaskHistoryRow> {
    const prior = await this.prisma.db.task.findFirst({
      where: { id: taskId, projectId },
      select: TASK_HISTORY_SELECT,
    })

    if (!prior) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return prior
  }

  findChartTasks(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskChartRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_CHART_SELECT,
    })
  }

  findSprintReportTasks(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_REPORT_SELECT,
    })
  }

  async findReportTasks(
    projectId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    if (taskIds.length === 0) return []

    const rows = await this.prisma.db.task.findMany({
      where: { projectId, id: { in: [...taskIds] } },
      select: TASK_REPORT_SELECT,
    })

    const foundIds = new Set(rows.map(({ id }) => id))

    const parentIds = new Set<string>()

    for (const { parentId } of rows) {
      if (parentId && !foundIds.has(parentId)) parentIds.add(parentId)
    }

    if (parentIds.size === 0) return rows

    const parents = await this.prisma.db.task.findMany({
      where: { projectId, id: { in: [...parentIds] } },
      select: TASK_REPORT_SELECT,
    })

    return [...rows, ...parents]
  }

  findSubtaskLinks(parentIds: readonly string[]): Promise<SubtaskLinkRow[]> {
    return this.prisma.db.task.findMany({
      where: { parentId: { in: [...parentIds] } },
      select: SUBTASK_LINK_SELECT,
    })
  }

  async presentTask(key: string, row: TaskRow): Promise<Task> {
    const [progress, spent, blockedIds] = await Promise.all([
      this.findProgress([row.id]),
      this.findSpent([row.id]),
      this.taskLinksService.findBlockedIds([row.id]),
    ])

    return toTask(
      row,
      key,
      progress.get(row.id) ?? NO_SUBTASKS,
      spent.get(row.id) ?? NO_SPENT,
      blockedIds.has(row.id),
    )
  }

  async presentTasks(key: string, rows: readonly TaskRow[]): Promise<Task[]> {
    const taskIds = rows.map(({ id }) => id)

    const [progress, spent, blockedIds] = await Promise.all([
      this.findProgress(taskIds),
      this.findSpent(taskIds),
      this.taskLinksService.findBlockedIds(taskIds),
    ])

    return rows.map((row) =>
      toTask(
        row,
        key,
        progress.get(row.id) ?? NO_SUBTASKS,
        spent.get(row.id) ?? NO_SPENT,
        blockedIds.has(row.id),
      ),
    )
  }

  private async findSpent(
    taskIds: readonly string[],
  ): Promise<ReadonlyMap<string, TaskSpent>> {
    if (taskIds.length === 0) return new Map()

    const subtasks = await this.findSubtaskLinks(taskIds)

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

    const where = { parentId: { in: [...parentIds] } }

    const [totals, doneCounts] = await Promise.all([
      this.prisma.db.task.groupBy({
        by: ['parentId'],
        where,
        _count: { _all: true },
      }),
      this.prisma.db.task.groupBy({
        by: ['parentId'],
        where: { ...where, status: { category: STATUS_CATEGORY.DONE } },
        _count: { _all: true },
      }),
    ])

    const doneByParent = new Map(
      doneCounts.map(({ parentId, _count }) => [parentId, _count._all]),
    )

    for (const { parentId, _count } of totals) {
      if (parentId === null) continue

      progress.set(parentId, {
        done: doneByParent.get(parentId) ?? 0,
        total: _count._all,
      })
    }

    return progress
  }
}
