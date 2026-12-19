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
import { toSprintTasksWhere, toTrashListWhere } from './tasks.utils'
import {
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
  TaskSubtaskCountRow,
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
import { ACTIVE_TASK } from './active'

@Injectable()
export class TasksRepository {
  constructor(private readonly prisma: PrismaService) {}

  async selectLastRank(projectId: string): Promise<string | null> {
    const lastTask = await this.prisma.db.task.findFirst({
      where: { projectId, ...ACTIVE_TASK },
      select: { rank: true },
      orderBy: [{ rank: 'desc' }, { id: 'desc' }],
    })

    return lastTask?.rank ?? null
  }

  insert(data: NewTask): Promise<TaskRow> {
    return this.prisma.db.task.create({ data, select: TASK_SELECT })
  }

  update(taskId: string, projectId: string, changes: TaskChanges): Promise<TaskRow> {
    return this.prisma.db.task.update({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      data: changes,
      select: TASK_SELECT,
    })
  }

  async updateRanks(
    projectId: string,
    renumbered: readonly RankedId[],
  ): Promise<void> {
    if (renumbered.length === 0) return

    await this.prisma.db.$executeRaw(updateTaskRanks(projectId, renumbered))
  }

  async updateDeleted(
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

  async updateSubtasksDeleted(
    parentId: string,
    projectId: string,
    deletion: TaskDeletion,
  ): Promise<void> {
    await this.prisma.db.task.updateMany({
      where: { parentId, projectId, ...ACTIVE_TASK },
      data: { ...deletion, deletedWithParent: true },
    })
  }

  async updateRestored(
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

  async updateSubtasksRestored(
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

  selectTrashedPage(
    projectId: string,
    page: number,
    pageSize: number,
  ): Promise<TrashedTaskRow[]> {
    return this.prisma.db.task.findMany({
      where: toTrashListWhere(projectId),
      select: TRASHED_TASK_SELECT,
      orderBy: [...TRASH_ORDER],
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
  }

  countTrashed(projectId: string): Promise<number> {
    return this.prisma.db.task.count({ where: toTrashListWhere(projectId) })
  }

  async selectTrashedSubtaskCounts(
    parentIds: readonly string[],
  ): Promise<TaskSubtaskCountRow[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['parentId'],
      where: { parentId: { in: [...parentIds] }, deletedWithParent: true },
      _count: { _all: true },
    })

    return groups.map(({ parentId, _count }) => ({ parentId, count: _count._all }))
  }

  selectTrashedAccessByNumber(
    projectId: string,
    number: number,
  ): Promise<TrashedAccessRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, deletedAt: { not: null } },
      select: TRASHED_ACCESS_SELECT,
    })
  }

  selectSubtaskIds(taskId: string, projectId: string): Promise<TaskIdRow[]> {
    return this.prisma.db.task.findMany({
      where: { parentId: taskId, projectId, ...ACTIVE_TASK },
      select: { id: true },
    })
  }

  selectColumn(projectId: string, statusId: string): Promise<RankedTask[]> {
    return this.prisma.db.task.findMany({
      where: { projectId, statusId, ...ACTIVE_TASK },
      select: RANKED_TASK_SELECT,
      orderBy: [...TASK_ORDER],
    })
  }

  selectListed(scope: TaskListScope, query: TasksQuery): Promise<TaskRow[]> {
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

  selectOnBoard(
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

  selectAssignedInProjects(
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

  selectByNumber(projectId: string, number: number): Promise<TaskRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, ...ACTIVE_TASK },
      select: TASK_SELECT,
    })
  }

  selectInProject(projectId: string, taskId: string): Promise<TaskRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      select: TASK_SELECT,
    })
  }

  selectIdByNumber(projectId: string, number: number): Promise<TaskIdRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, ...ACTIVE_TASK },
      select: { id: true },
    })
  }

  selectAccessByNumber(
    projectId: string,
    number: number,
  ): Promise<TaskAccessRow | null> {
    return this.prisma.db.task.findFirst({
      where: { projectId, number, ...ACTIVE_TASK },
      select: TASK_ACCESS_SELECT,
    })
  }

  selectHistoryRow(
    projectId: string,
    taskId: string,
  ): Promise<TaskHistoryRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      select: TASK_HISTORY_SELECT,
    })
  }

  selectNotificationTarget(taskId: string): Promise<TaskNotificationRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, ...ACTIVE_TASK },
      select: TASK_NOTIFICATION_SELECT,
    })
  }

  selectVisibleRefs(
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

  selectChartRowsInSprint(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskChartRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_CHART_SELECT,
    })
  }

  selectReportRowsInSprint(
    projectId: string,
    sprintId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.prisma.db.task.findMany({
      where: toSprintTasksWhere(projectId, sprintId, taskIds),
      select: TASK_REPORT_SELECT,
    })
  }

  selectReportRows(
    projectId: string,
    taskIds: readonly string[],
  ): Promise<TaskReportRow[]> {
    return this.prisma.db.task.findMany({
      where: { projectId, id: { in: [...taskIds] }, ...ACTIVE_TASK },
      select: TASK_REPORT_SELECT,
    })
  }

  selectSubtaskLinks(parentIds: readonly string[]): Promise<SubtaskLinkRow[]> {
    return this.prisma.db.task.findMany({
      where: { parentId: { in: [...parentIds] }, ...ACTIVE_TASK },
      select: SUBTASK_LINK_SELECT,
    })
  }

  selectSprintId(taskId: string): Promise<TaskSprintRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, ...ACTIVE_TASK },
      select: { sprintId: true },
    })
  }

  selectParentRef(projectId: string, taskId: string): Promise<TaskParentRow | null> {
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
