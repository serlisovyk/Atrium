import { Injectable } from '@nestjs/common'
import {
  OPEN_STATUS_CATEGORIES,
  STATUS_CATEGORY,
  type CreateStatusRequest,
  type StatusCategory,
  type UpdateStatusRequest,
} from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import type { RankedId } from '@shared/sql'
import { updateStatusRanks } from './statuses.sql'
import {
  MOVE_TARGET_SELECT,
  NEW_TASK_STATUS_SELECT,
  RANKED_STATUS_SELECT,
  STATUS_ORDER,
  STATUS_SEED_SELECT,
  STATUS_SELECT,
  STATUS_CATEGORY_SELECT,
  STATUS_RANK_SELECT,
  STATUS_RANK_DESC_ORDER,
} from './statuses.constants'
import type {
  MoveTarget,
  NewTaskStatusRow,
  RankedStatus,
  RankedStatusSeed,
  StatusCategoryRow,
  StatusRankRow,
  StatusRow,
  StatusSeed,
} from './statuses.types'

@Injectable()
export class StatusesRepository {
  constructor(private readonly prisma: PrismaService) {}

  countOfProject(projectId: string): Promise<number> {
    return this.prisma.db.status.count({ where: { projectId } })
  }

  selectOfProject(projectId: string): Promise<StatusRow[]> {
    return this.prisma.db.status.findMany({
      where: { projectId },
      select: STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  selectOfProjects(projectIds: readonly string[]): Promise<StatusRow[]> {
    return this.prisma.db.status.findMany({
      where: { projectId: { in: [...projectIds] } },
      select: STATUS_SELECT,
    })
  }

  selectByIds(
    projectId: string,
    statusIds: readonly string[],
  ): Promise<StatusRow[]> {
    return this.prisma.db.status.findMany({
      where: { id: { in: [...statusIds] }, projectId },
      select: STATUS_SELECT,
    })
  }

  selectCategory(projectId: string, id: string): Promise<StatusCategoryRow | null> {
    return this.prisma.db.status.findFirst({
      where: { id, projectId },
      select: STATUS_CATEGORY_SELECT,
    })
  }

  selectFirstInCategories(
    projectId: string,
    categories: readonly StatusCategory[],
  ): Promise<NewTaskStatusRow | null> {
    return this.prisma.db.status.findFirst({
      where: { projectId, category: { in: [...categories] } },
      select: NEW_TASK_STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  selectSeeds(projectId: string): Promise<StatusSeed[]> {
    return this.prisma.db.status.findMany({
      where: { projectId },
      select: STATUS_SEED_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  selectLastRank(projectId: string): Promise<StatusRankRow | null> {
    return this.prisma.db.status.findFirst({
      where: { projectId },
      select: STATUS_RANK_SELECT,
      orderBy: [...STATUS_RANK_DESC_ORDER],
    })
  }

  selectRanked(projectId: string): Promise<RankedStatus[]> {
    return this.prisma.db.status.findMany({
      where: { projectId },
      select: RANKED_STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })
  }

  selectMoveTarget(projectId: string, id: string): Promise<MoveTarget | null> {
    return this.prisma.db.status.findFirst({
      where: { id, projectId },
      select: MOVE_TARGET_SELECT,
    })
  }

  countOpenExcept(projectId: string, id: string): Promise<number> {
    return this.prisma.db.status.count({
      where: {
        projectId,
        id: { not: id },
        category: { in: [...OPEN_STATUS_CATEGORIES] },
      },
    })
  }

  countDoneExcept(projectId: string, id: string): Promise<number> {
    return this.prisma.db.status.count({
      where: { projectId, id: { not: id }, category: STATUS_CATEGORY.DONE },
    })
  }

  async insertMany(
    projectId: string,
    seeds: readonly RankedStatusSeed[],
  ): Promise<void> {
    await this.prisma.db.status.createMany({
      data: seeds.map((seed) => ({ ...seed, projectId })),
    })
  }

  insert(
    projectId: string,
    body: CreateStatusRequest,
    rank: string,
  ): Promise<StatusRow> {
    return this.prisma.db.status.create({
      data: { ...body, projectId, rank },
      select: STATUS_SELECT,
    })
  }

  update(
    id: string,
    projectId: string,
    changes: UpdateStatusRequest,
  ): Promise<StatusRow> {
    return this.prisma.db.status.update({
      where: { id, projectId },
      data: changes,
      select: STATUS_SELECT,
    })
  }

  async updateRanks(
    projectId: string,
    renumbered: readonly RankedId[],
  ): Promise<void> {
    if (renumbered.length === 0) return

    await this.prisma.db.$executeRaw(updateStatusRanks(projectId, renumbered))
  }

  updateRank(id: string, projectId: string, rank: string): Promise<StatusRow> {
    return this.prisma.db.status.update({
      where: { id, projectId },
      data: { rank },
      select: STATUS_SELECT,
    })
  }

  async delete(id: string, projectId: string): Promise<void> {
    await this.prisma.db.status.delete({ where: { id, projectId } })
  }
}
