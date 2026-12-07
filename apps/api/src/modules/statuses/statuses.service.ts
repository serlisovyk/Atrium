import { Injectable } from '@nestjs/common'
import type { StatusesResponse } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { ProjectsService } from '@modules/projects'
import type { WorkspaceContext } from '@modules/workspaces'
import { STATUS_ORDER } from '@shared/constants'
import { STATUS_SELECT } from './statuses.constants'

@Injectable()
export class StatusesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly projectsService: ProjectsService,
  ) {}

  async list(
    context: WorkspaceContext,
    userId: string,
    key: string,
  ): Promise<StatusesResponse> {
    const { id: projectId } = await this.projectsService.findVisible(
      context,
      userId,
      key,
    )

    const statuses = await this.prisma.status.findMany({
      where: { projectId },
      select: STATUS_SELECT,
      orderBy: [...STATUS_ORDER],
    })

    return { statuses }
  }
}
