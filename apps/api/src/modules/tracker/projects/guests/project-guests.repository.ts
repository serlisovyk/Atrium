import { Injectable } from '@nestjs/common'
import { PrismaService } from '@common/prisma'
import {
  PROJECT_GUEST_ORDER,
  PROJECT_GUEST_SELECT,
} from './project-guests.constants'
import type { ProjectGuestRow } from './project-guests.types'

@Injectable()
export class ProjectGuestsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findOfProject(projectId: string): Promise<ProjectGuestRow[]> {
    return this.prisma.db.projectGuest.findMany({
      where: { projectId },
      select: PROJECT_GUEST_SELECT,
      orderBy: [...PROJECT_GUEST_ORDER],
    })
  }

  create(projectId: string, membershipId: string): Promise<ProjectGuestRow> {
    return this.prisma.db.projectGuest.create({
      data: { projectId, membershipId },
      select: PROJECT_GUEST_SELECT,
    })
  }

  async deleteOfUser(
    projectId: string,
    workspaceId: string,
    userId: string,
  ): Promise<boolean> {
    const { count } = await this.prisma.db.projectGuest.deleteMany({
      where: { projectId, membership: { userId, workspaceId } },
    })

    return count > 0
  }

  async deleteOfUserInWorkspace(workspaceId: string, userId: string): Promise<void> {
    await this.prisma.db.projectGuest.deleteMany({
      where: { membership: { userId, workspaceId } },
    })
  }
}
