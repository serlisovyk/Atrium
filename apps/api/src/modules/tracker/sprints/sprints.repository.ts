import { Injectable } from '@nestjs/common'
import { SPRINT_STATE } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { SPRINT_ORDER, SPRINT_REF_SELECT, SPRINT_SELECT } from './sprints.constants'
import type {
  NewSprint,
  SprintChanges,
  SprintRefRow,
  SprintRow,
} from './sprints.types'

@Injectable()
export class SprintsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOfProject(projectId: string): Promise<SprintRow[]> {
    return this.prisma.db.sprint.findMany({
      where: { projectId },
      select: SPRINT_SELECT,
      orderBy: [...SPRINT_ORDER],
    })
  }

  findInProject(projectId: string, id: string): Promise<SprintRow | null> {
    return this.prisma.db.sprint.findFirst({
      where: { id, projectId },
      select: SPRINT_SELECT,
    })
  }

  findActive(projectId: string): Promise<SprintRow | null> {
    return this.prisma.db.sprint.findFirst({
      where: { projectId, state: SPRINT_STATE.ACTIVE },
      select: SPRINT_SELECT,
    })
  }

  findLatestCompleted(projectId: string, size: number): Promise<SprintRow[]> {
    return this.prisma.db.sprint.findMany({
      where: { projectId, state: SPRINT_STATE.COMPLETED },
      select: SPRINT_SELECT,
      orderBy: [{ number: 'desc' }],
      take: size,
    })
  }

  findRefs(
    projectId: string,
    sprintIds: readonly string[],
  ): Promise<SprintRefRow[]> {
    return this.prisma.db.sprint.findMany({
      where: { id: { in: [...sprintIds] }, projectId },
      select: SPRINT_REF_SELECT,
    })
  }

  countActive(projectId: string): Promise<number> {
    return this.prisma.db.sprint.count({
      where: { projectId, state: SPRINT_STATE.ACTIVE },
    })
  }

  countOpen(projectId: string, id: string): Promise<number> {
    return this.prisma.db.sprint.count({
      where: {
        id,
        projectId,
        state: { in: [SPRINT_STATE.PLANNED, SPRINT_STATE.ACTIVE] },
      },
    })
  }

  countPlanned(projectId: string, id: string): Promise<number> {
    return this.prisma.db.sprint.count({
      where: { id, projectId, state: SPRINT_STATE.PLANNED },
    })
  }

  create(data: NewSprint): Promise<SprintRow> {
    return this.prisma.db.sprint.create({ data, select: SPRINT_SELECT })
  }

  update(id: string, projectId: string, changes: SprintChanges): Promise<SprintRow> {
    return this.prisma.db.sprint.update({
      where: { id, projectId },
      data: changes,
      select: SPRINT_SELECT,
    })
  }

  markActive(
    id: string,
    projectId: string,
    startPoints: number,
    startDate: Date,
  ): Promise<SprintRow> {
    return this.prisma.db.sprint.update({
      where: { id, projectId },
      data: { state: SPRINT_STATE.ACTIVE, startPoints, startDate },
      select: SPRINT_SELECT,
    })
  }

  markCompleted(
    id: string,
    projectId: string,
    completedPoints: number,
  ): Promise<SprintRow> {
    return this.prisma.db.sprint.update({
      where: { id, projectId },
      data: { state: SPRINT_STATE.COMPLETED, completedPoints },
      select: SPRINT_SELECT,
    })
  }

  async delete(id: string, projectId: string): Promise<void> {
    await this.prisma.db.sprint.delete({ where: { id, projectId } })
  }
}
