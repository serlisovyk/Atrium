import { Injectable } from '@nestjs/common'
import { STATUS_CATEGORY, type TasksQuery } from '@atrium/shared'
import { toVisibleProjectsWhere } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type Prisma } from '@common/prisma'
import type { RankedId } from '@shared/sql'
import { updateTaskRanks } from './tasks.sql'
import {
  toOverdueWhere,
  toPagination,
  toSprintWhere,
  toTaskListOrder,
  toTaskListWhere,
} from './tasks-list.utils'
import { toSprintTasksWhere } from './tasks.utils'
import {
  ACTIVE_TASK,
  ASSIGNED_TASK_SELECT,
  RANKED_TASK_SELECT,
  SUBTASK_LINK_SELECT,
  TASK_ACCESS_SELECT,
  TASK_CHART_SELECT,
  TASK_HISTORY_SELECT,
  TASK_NOTIFICATION_SELECT,
  TASK_ORDER,
  TASK_REF_SELECT,
  TASK_REPORT_SELECT,
  TASK_RESTORATION,
  TASK_SELECT,
  TRASH_ORDER,
  TRASHED_ACCESS_SELECT,
  TRASHED_TASK_SELECT,
} from './tasks.constants'
import type {
  NewTask,
  RankedTask,
  SubtaskLinkRow,
  AssignedTaskRow,
  TaskAccessRow,
  TaskChanges,
  TaskDeletion,
  TaskChartRow,
  TaskHistoryRow,
  TaskIdRow,
  TaskListScope,
  TaskNotificationRow,
  TaskLoadRange,
  TaskParentRow,
  TaskRefRow,
  TaskReportRow,
  TaskRow,
  TaskSprintRow,
  TrashedAccessRow,
  TrashedTaskRow,
} from './tasks.types'

@Injectable()
export class TasksRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findLastRank(projectId: string): Promise<string | null> {
    const lastTask = await this.prisma.db.task.findFirst({
      where: { projectId, ...ACTIVE_TASK },
      select: { rank: true },
      orderBy: [{ rank: 'desc' }, { id: 'desc' }],
    })

    return lastTask?.rank ?? null
  }

  create(data: NewTask): Promise<TaskRow> {
    return this.prisma.db.task.create({ data, select: TASK_SELECT })
  }

  update(taskId: string, projectId: string, changes: TaskChanges): Promise<TaskRow> {
    return this.prisma.db.task.update({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      data: changes,
      select: TASK_SELECT,
    })
  }

  async setRanks(projectId: string, renumbered: readonly RankedId[]): Promise<void> {
    if (renumbered.length === 0) return

    await this.prisma.db.$executeRaw(updateTaskRanks(projectId, renumbered))
  }

  async markDeleted(
    taskId: string,
    projectId: string,
    deletion: TaskDeletion,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.task.updateMany({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      data: deletion,
    })

    return count > 0
  }

  async markSubtasksDeleted(
    parentId: string,
    projectId: string,
    deletion: TaskDeletion,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { parentId, projectId, ...ACTIVE_TASK },
      data: deletion,
    })
  }

  async markRestored(
    taskId: string,
    projectId: string,
    deletedAt: Date,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.task.updateMany({
      where: { id: taskId, projectId, deletedAt },
      data: TASK_RESTORATION,
    })

    return count > 0
  }

  async markSubtasksRestored(
    parentId: string,
    projectId: string,
    deletedAt: Date,
  ): Promise<number> {
    const { count } = await this.prisma.db.task.updateMany({
      where: { parentId, projectId, deletedAt },
      data: TASK_RESTORATION,
    })

    return count
  }

  async deleteTrashed(taskId: string, projectId: string): Promise<boolean> {
    const { count } = await this.prisma.db.task.deleteMany({
      where: { id: taskId, projectId, deletedAt: { not: null } },
    })

    return count > 0
  }

  async deleteAllTrashed(projectId: string): Promise<number> {
    const { count } = await this.prisma.db.task.deleteMany({
      where: { projectId, deletedAt: { not: null } },
    })

    return count
  }

  findTrashed(projectId: string): Promise<TrashedTaskRow[]> {
    return this.prisma.db.task.findMany({
      where: { projectId, deletedAt: { not: null } },
      select: TRASHED_TASK_SELECT,
      orderBy: [...TRASH_ORDER],
    })
  }

  findTrashedAccessByNumber(
    projectId: string,
    number: number,
  ): Promise<TrashedAccessRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, deletedAt: { not: null } },
      select: TRASHED_ACCESS_SELECT,
    })
  }

  findSubtaskIds(taskId: string, projectId: string): Promise<TaskIdRow[]> {
    return this.prisma.db.task.findMany({
      where: { parentId: taskId, projectId, ...ACTIVE_TASK },
      select: { id: true },
    })
  }

  findColumn(projectId: string, statusId: string): Promise<RankedTask[]> {
    return this.prisma.db.task.findMany({
      where: { projectId, statusId, ...ACTIVE_TASK },
      select: RANKED_TASK_SELECT,
      orderBy: [...TASK_ORDER],
    })
  }

  findListed(scope: TaskListScope, query: TasksQuery): Promise<TaskRow[]> {
    const { sort, direction, page, pageSize } = query

    return this.prisma.db.task.findMany({
      where: toTaskListWhere(scope, query),
      select: TASK_SELECT,
      orderBy: toTaskListOrder(sort, direction),
      ...toPagination(page, pageSize),
    })
  }

  countListed(scope: TaskListScope, query: TasksQuery): Promise<number> {
    return this.prisma.db.task.count({ where: toTaskListWhere(scope, query) })
  }

  findOnBoard(
    projectId: string,
    closedSince: Date,
    sprintValues: readonly string[] | undefined,
  ): Promise<TaskRow[]> {
    const filters: Prisma.TaskWhereInput[] = [
      { OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }] },
    ]

    const sprintWhere = toSprintWhere(sprintValues)

    if (sprintWhere) filters.push(sprintWhere)

    return this.prisma.db.task.findMany({
      where: { projectId, ...ACTIVE_TASK, AND: filters },
      select: TASK_SELECT,
      orderBy: [...TASK_ORDER],
    })
  }

  findAssignedInProjects(
    projectIds: readonly string[],
    assigneeId: string,
    closedSince: Date,
  ): Promise<AssignedTaskRow[]> {
    return this.prisma.db.task.findMany({
      where: {
        projectId: { in: [...projectIds] },
        assigneeId,
        ...ACTIVE_TASK,
        OR: [{ closedAt: null }, { closedAt: { gte: closedSince } }],
      },
      select: ASSIGNED_TASK_SELECT,
    })
  }

  findByNumber(projectId: string, number: number): Promise<TaskRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, ...ACTIVE_TASK },
      select: TASK_SELECT,
    })
  }

  findInProject(projectId: string, taskId: string): Promise<TaskRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      select: TASK_SELECT,
    })
  }

  findIdByNumber(projectId: string, number: number): Promise<TaskIdRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, ...ACTIVE_TASK },
      select: { id: true },
    })
  }

  findAccessByNumber(
    projectId: string,
    number: number,
  ): Promise<TaskAccessRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, ...ACTIVE_TASK },
      select: TASK_ACCESS_SELECT,
    })
  }

  findHistoryRow(projectId: string, taskId: string): Promise<TaskHistoryRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      select: TASK_HISTORY_SELECT,
    })
  }

  findNotificationTarget(taskId: string): Promise<TaskNotificationRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, ...ACTIVE_TASK },
      select: TASK_NOTIFICATION_SELECT,
    })
  }

  findVisibleRefs(
    context: WorkspaceContext,
    userId: string,
    taskIds: readonly string[],
  ): Promise<TaskRefRow[]> {
    return this.prisma.db.task.findMany({
      where: {
        id: { in: [...taskIds] },
        ...ACTIVE_TASK,
        project: toVisibleProjectsWhere(context, userId),
      },
      select: TASK_REF_SELECT,
    })
  }

  findChartRowsInSprint(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskChartRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_CHART_SELECT,
    })
  }

  findReportRowsInSprint(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_REPORT_SELECT,
    })
  }

  findReportRows(
    projectId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.prisma.db.task.findMany({
      where: { projectId, id: { in: [...taskIds] }, ...ACTIVE_TASK },
      select: TASK_REPORT_SELECT,
    })
  }

  findSubtaskLinks(parentIds: readonly string[]): Promise<SubtaskLinkRow[]> {
    return this.prisma.db.task.findMany({
      where: { parentId: { in: [...parentIds] }, ...ACTIVE_TASK },
      select: SUBTASK_LINK_SELECT,
    })
  }

  findSprintId(taskId: string): Promise<TaskSprintRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, ...ACTIVE_TASK },
      select: { sprintId: true },
    })
  }

  findParentRef(projectId: string, taskId: string): Promise<TaskParentRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      select: { parentId: true },
    })
  }

  countSubtasks(taskId: string): Promise<number> {
    return this.prisma.db.task.count({
      where: { parentId: taskId, ...ACTIVE_TASK },
    })
  }

  countSubtasksByParent(parentIds: readonly string[]) {
    return this.prisma.db.task.groupBy({
      by: ['parentId'],
      where: { parentId: { in: [...parentIds] }, ...ACTIVE_TASK },
      _count: { _all: true },
    })
  }

  countDoneSubtasksByParent(parentIds: readonly string[]) {
    return this.prisma.db.task.groupBy({
      by: ['parentId'],
      where: {
        parentId: { in: [...parentIds] },
        ...ACTIVE_TASK,
        status: { category: STATUS_CATEGORY.DONE },
      },
      _count: { _all: true },
    })
  }

  countByStatus(projectId: string) {
    return this.prisma.db.task.groupBy({
      by: ['statusId'],
      where: { projectId, ...ACTIVE_TASK },
      _count: { _all: true },
    })
  }

  countByPriority(projectId: string) {
    return this.prisma.db.task.groupBy({
      by: ['priority'],
      where: { projectId, ...ACTIVE_TASK },
      _count: { _all: true },
    })
  }

  countOverdue(projectId: string, today: string): Promise<number> {
    return this.prisma.db.task.count({
      where: { projectId, ...ACTIVE_TASK, ...toOverdueWhere(today) },
    })
  }

  countOpenByAssignee(projectId: string) {
    return this.prisma.db.task.groupBy({
      by: ['assigneeId'],
      where: { projectId, closedAt: null, ...ACTIVE_TASK },
      _count: { _all: true },
      _sum: { estimateMinutes: true },
    })
  }

  countOverdueByAssignee(projectId: string, today: string) {
    return this.prisma.db.task.groupBy({
      by: ['assigneeId'],
      where: { projectId, ...ACTIVE_TASK, ...toOverdueWhere(today) },
      _count: { _all: true },
    })
  }

  countClosedByAssignee(projectId: string, range: TaskLoadRange) {
    const { closedFrom, closedTo } = range

    return this.prisma.db.task.groupBy({
      by: ['assigneeId'],
      where: {
        projectId,
        ...ACTIVE_TASK,
        closedAt: { gte: closedFrom, lt: closedTo },
      },
      _count: { _all: true },
    })
  }
}
