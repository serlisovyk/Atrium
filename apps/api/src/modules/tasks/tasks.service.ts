import { Injectable, NotFoundException } from '@nestjs/common'
import {
  STATUS_CATEGORY,
  type Task,
  type TaskResponse,
  type TasksResponse,
} from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { ProjectsService } from '@modules/projects'
import type { WorkspaceContext } from '@modules/workspaces'
import {
  NO_SUBTASKS,
  TASK_NOT_FOUND_MESSAGE,
  TASK_ORDER,
  TASK_SELECT,
} from './tasks.constants'
import type { SubtaskProgress, TaskRow } from './tasks.types'
import { toTask } from './tasks.utils'

@Injectable()
export class TasksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<TasksResponse> {
    const { id: projectId } = await this.projectsService.findVisible(
      context,
      userId,
      key,
    )

    const rows = await this.prisma.task.findMany({
      where: { projectId },
      select: TASK_SELECT,
      orderBy: [...TASK_ORDER],
    })

    return { tasks: await this.presentTasks(key, rows) }
  }

  async open(
    context: WorkspaceContext,
    userId: string,
    key: string,
    number: number,
  ): Promise<TaskResponse> {
    const { id: projectId } = await this.projectsService.findVisible(
      context,
      userId,
      key,
    )

    const row = await this.prisma.task.findFirst({
      where: { projectId, number },
      select: TASK_SELECT,
    })

    if (!row) throw new NotFoundException(TASK_NOT_FOUND_MESSAGE)

    return { task: await this.presentTask(key, row) }
  }

  private async presentTask(key: string, row: TaskRow): Promise<Task> {
    const progress = await this.findProgress([row.id])

    return toTask(row, key, progress.get(row.id) ?? NO_SUBTASKS)
  }

  private async presentTasks(
    key: string,
    rows: readonly TaskRow[],
  ): Promise<Task[]> {
    const progress = await this.findProgress(rows.map(({ id }) => id))

    return rows.map((row) => toTask(row, key, progress.get(row.id) ?? NO_SUBTASKS))
  }

  private async findProgress(
    parentIds: readonly string[],
  ): Promise<ReadonlyMap<string, SubtaskProgress>> {
    const progress = new Map<string, SubtaskProgress>()

    if (parentIds.length === 0) return progress

    const where = { parentId: { in: [...parentIds] } }

    const [totals, doneCounts] = await Promise.all([
      this.prisma.task.groupBy({ by: ['parentId'], where, _count: { _all: true } }),
      this.prisma.task.groupBy({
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
