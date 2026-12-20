import { Injectable } from '@nestjs/common'
import type { SavedKind } from '@atrium/shared'
import { ACTIVE_TASK } from '@modules/tracker/tasks/active'
import { PrismaService } from '@common/prisma'
import { toSavedWhere } from './saved.utils'
import {
  SAVED_ORDER,
  SAVED_SELECT,
  SAVED_TASK_REF_SELECT,
  SAVED_PROJECT_REF_SELECT,
  TASK_PROJECT_REF_SELECT,
} from './saved.constants'
import type {
  SavedProjectRef,
  SavedRow,
  SavedTaskRef,
  TaskProjectRef,
} from './saved.types'

@Injectable()
export class SavedRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectPageOfUser(
    userId: string,
    kind: SavedKind | undefined,
    page: number,
    pageSize: number,
  ): Promise<SavedRow[]> {
    return this.prisma.db.savedItem.findMany({
      where: toSavedWhere(userId, kind),
      orderBy: [...SAVED_ORDER],
      select: SAVED_SELECT,
      skip: (page - 1) * pageSize,
      take: pageSize,
    })
  }

  countOfUser(userId: string, kind: SavedKind | undefined): Promise<number> {
    return this.prisma.db.savedItem.count({ where: toSavedWhere(userId, kind) })
  }

  selectTaskRefs(
    userId: string,
    taskIds: readonly string[],
  ): Promise<SavedTaskRef[]> {
    return this.prisma.db.savedItem.findMany({
      where: { userId, taskId: { in: [...taskIds] } },
      select: SAVED_TASK_REF_SELECT,
    })
  }

  selectProjectRefs(
    userId: string,
    projectIds: readonly string[],
  ): Promise<SavedProjectRef[]> {
    return this.prisma.db.savedItem.findMany({
      where: { userId, projectId: { in: [...projectIds] } },
      select: SAVED_PROJECT_REF_SELECT,
    })
  }

  async insertTask(userId: string, taskId: string): Promise<void> {
    await this.prisma.db.savedItem.createMany({
      data: [{ userId, taskId }],
      skipDuplicates: true,
    })
  }

  async insertProject(userId: string, projectId: string): Promise<void> {
    await this.prisma.db.savedItem.createMany({
      data: [{ userId, projectId }],
      skipDuplicates: true,
    })
  }

  async deleteTask(userId: string, taskId: string): Promise<void> {
    await this.prisma.db.savedItem.deleteMany({ where: { userId, taskId } })
  }

  async deleteProject(userId: string, projectId: string): Promise<void> {
    await this.prisma.db.savedItem.deleteMany({ where: { userId, projectId } })
  }

  async deleteOfMember(userId: string, workspaceId: string): Promise<void> {
    await this.prisma.db.savedItem.deleteMany({
      where: {
        userId,
        OR: [{ task: { project: { workspaceId } } }, { project: { workspaceId } }],
      },
    })
  }

  async deleteOfProjects(userId: string, projectIds: string[]): Promise<void> {
    await this.prisma.db.savedItem.deleteMany({
      where: {
        userId,
        OR: [
          { task: { projectId: { in: projectIds } } },
          { projectId: { in: projectIds } },
        ],
      },
    })
  }

  async deleteOfGuest(userId: string, projectId: string): Promise<void> {
    await this.prisma.db.savedItem.deleteMany({
      where: { userId, OR: [{ task: { projectId } }, { projectId }] },
    })
  }

  selectActiveTaskProject(taskId: string): Promise<TaskProjectRef | null> {
    return this.prisma.db.task.findFirst({
      where: { id: taskId, ...ACTIVE_TASK },
      select: TASK_PROJECT_REF_SELECT,
    })
  }
}
