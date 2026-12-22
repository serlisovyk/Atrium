import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import {
  LABEL_ORDER,
  LABEL_SEED_SELECT,
  LABEL_SELECT,
  LABEL_ID_SELECT,
  LABEL_NAME_KEY_SELECT,
} from './labels.constants'
import type {
  LabelChanges,
  LabelIdRow,
  LabelNameKeyRow,
  LabelRow,
  LabelSeedRow,
  NewLabel,
} from './labels.types'

@Injectable()
export class LabelsRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectOfProject(projectId: string): Promise<LabelRow[]> {
    return this.prisma.db.label.findMany({
      where: { projectId },
      select: LABEL_SELECT,
      orderBy: [...LABEL_ORDER],
    })
  }

  countOfProject(projectId: string): Promise<number> {
    return this.prisma.db.label.count({ where: { projectId } })
  }

  selectByIds(projectId: string, labelIds: readonly string[]): Promise<LabelRow[]> {
    return this.prisma.db.label.findMany({
      where: { id: { in: [...labelIds] }, projectId },
      select: LABEL_SELECT,
    })
  }

  selectByNameKeys(
    projectId: string,
    nameKeys: readonly string[],
  ): Promise<LabelNameKeyRow[]> {
    return this.prisma.db.label.findMany({
      where: { projectId, nameKey: { in: [...nameKeys] } },
      select: LABEL_NAME_KEY_SELECT,
    })
  }

  countInProject(projectId: string, labelIds: readonly string[]): Promise<number> {
    return this.prisma.db.label.count({
      where: { id: { in: [...labelIds] }, projectId },
    })
  }

  selectIdInProject(projectId: string, id: string): Promise<LabelIdRow | null> {
    return this.prisma.db.label.findFirst({
      where: { id, projectId },
      select: LABEL_ID_SELECT,
    })
  }

  selectSeeds(projectId: string): Promise<LabelSeedRow[]> {
    return this.prisma.db.label.findMany({
      where: { projectId },
      select: LABEL_SEED_SELECT,
      orderBy: [...LABEL_ORDER],
    })
  }

  async insertMany(
    projectId: string,
    seeds: readonly LabelSeedRow[],
  ): Promise<void> {
    await this.prisma.db.label.createMany({
      data: seeds.map((seed) => ({ ...seed, projectId })),
    })
  }

  insert(projectId: string, label: NewLabel): Promise<LabelRow> {
    return this.prisma.db.label.create({
      data: { projectId, ...label },
      select: LABEL_SELECT,
    })
  }

  update(id: string, projectId: string, changes: LabelChanges): Promise<LabelRow> {
    return this.prisma.db.label.update({
      where: { id, projectId },
      data: changes,
      select: LABEL_SELECT,
    })
  }

  async delete(id: string, projectId: string): Promise<void> {
    await this.prisma.db.label.delete({ where: { id, projectId } })
  }

  async updateOfTask(taskId: string, labelIds: readonly string[]): Promise<void> {
    await this.prisma.db.taskLabel.deleteMany({ where: { taskId } })

    await this.prisma.db.taskLabel.createMany({
      data: labelIds.map((labelId) => ({ taskId, labelId })),
    })
  }

  countOfLabel(labelId: string): Promise<number> {
    return this.prisma.db.taskLabel.count({ where: { labelId } })
  }
}
