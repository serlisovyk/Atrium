import { Injectable } from '@nestjs/common'
import { STATUS_CATEGORY, type TasksQuery } from '@atrium/shared'
import { toVisibleProjectsWhere } from '@modules/tracker/projects/access'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { PrismaService, type Prisma } from '@common/prisma'
import type { RankedId } from '@shared/sql'
import { lockActiveTask, updateTaskRanks } from './tasks.sql'
import {
  toOpenOrClosedSinceWhere,
  toPagination,
  toSprintWhere,
  toTaskListOrder,
  toTaskListWhere,
} from './tasks-where.utils'
import {
  ASSIGNED_TASK_SELECT,
  RANKED_TASK_SELECT,
  SUBTASK_LINK_SELECT,
  TASK_ACCESS_SELECT,
  TASK_HISTORY_SELECT,
  TASK_NOTIFICATION_SELECT,
  TASK_ORDER,
  TASK_REF_SELECT,
  TASK_SELECT,
  TASK_RANK_DESC_ORDER,
  TASK_TIE_BREAK,
  TASK_ID_SELECT,
  TASK_SPRINT_SELECT,
  TASK_PARENT_SELECT,
} from './tasks.constants'
import type {
  NewTask,
  RankedTask,
  SubtaskLinkRow,
  AssignedTaskRow,
  TaskAccessRow,
  TaskChanges,
  TaskDeletion,
  TaskHistoryRow,
  TaskIdRow,
  TaskSubtaskCountRow,
  TaskListScope,
  TaskNotificationRow,
  TaskParentRow,
  TaskRefRow,
  TaskRow,
  TaskSprintRow,
} from './tasks.types'
import { ACTIVE_TASK } from './active'

@Injectable()
export class TasksRepository {
  constructor(private readonly prisma: PrismaService) {}

  async selectLastRank(projectId: string): Promise<string | null> {
    const lastTask = await this.prisma.db.task.findFirst({
      where: { projectId, ...ACTIVE_TASK },
      select: { rank: true },
      orderBy: [...TASK_RANK_DESC_ORDER],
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

  async updateIfCurrent(
    taskId: string,
    projectId: string,
    expectedUpdatedAt: Date,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.task.updateMany({
      where: { id: taskId, projectId, updatedAt: expectedUpdatedAt, ...ACTIVE_TASK },
      data: { updatedAt: new Date() },
    })

    return count > 0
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

  selectSubtaskIds(taskId: string, projectId: string): Promise<TaskIdRow[]> {
    return this.prisma.db.task.findMany({
      where: { parentId: taskId, projectId, ...ACTIVE_TASK },
      select: TASK_ID_SELECT,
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
    const filters: Prisma.TaskWhereInput[] = [toOpenOrClosedSinceWhere(closedSince)]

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
        ...toOpenOrClosedSinceWhere(closedSince),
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
      select: TASK_ID_SELECT,
    })
  }

  lockByNumber(projectId: string, number: number): Promise<TaskIdRow[]> {
    return this.prisma.db.$queryRaw<TaskIdRow[]>(lockActiveTask(projectId, number))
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

  selectSubtasks(parentId: string, limit: number): Promise<TaskRow[]> {
    return this.prisma.db.task.findMany({
      where: { parentId, ...ACTIVE_TASK },
      select: TASK_SELECT,
      orderBy: TASK_TIE_BREAK,
      take: limit,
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
      select: TASK_SPRINT_SELECT,
    })
  }

  selectParentRef(projectId: string, taskId: string): Promise<TaskParentRow | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, projectId, ...ACTIVE_TASK },
      select: TASK_PARENT_SELECT,
    })
  }

  countSubtasks(taskId: string): Promise<number> {
    return this.prisma.db.task.count({
      where: { parentId: taskId, ...ACTIVE_TASK },
    })
  }

  async countSubtasksByParent(
    parentIds: readonly string[],
  ): Promise<TaskSubtaskCountRow[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['parentId'],
      where: { parentId: { in: [...parentIds] }, ...ACTIVE_TASK },
      _count: { _all: true },
    })

    return groups.map(({ parentId, _count }) => ({ parentId, count: _count._all }))
  }

  async countDoneSubtasksByParent(
    parentIds: readonly string[],
  ): Promise<TaskSubtaskCountRow[]> {
    const groups = await this.prisma.db.task.groupBy({
      by: ['parentId'],
      where: {
        parentId: { in: [...parentIds] },
        ...ACTIVE_TASK,
        status: { category: STATUS_CATEGORY.DONE },
      },
      _count: { _all: true },
    })

    return groups.map(({ parentId, _count }) => ({ parentId, count: _count._all }))
  }
}
