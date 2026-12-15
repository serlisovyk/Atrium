import { Injectable } from '@nestjs/common'
import type { UpdateWorkspaceRequest } from '@atrium/shared'
import { WORKSPACE_SELECT, type WorkspaceRow } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import type { NewWorkspace } from './workspaces.types'

@Injectable()
export class WorkspacesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: NewWorkspace): Promise<WorkspaceRow> {
    return this.prisma.db.workspace.create({ data, select: WORKSPACE_SELECT })
  }

  updateSettings(
    id: string,
    changes: UpdateWorkspaceRequest,
  ): Promise<WorkspaceRow> {
    return this.prisma.db.workspace.update({
      where: { id },
      data: changes,
      select: WORKSPACE_SELECT,
    })
  }

  async delete(id: string): Promise<void> {
    await this.prisma.db.workspace.delete({ where: { id } })
  }

  async deleteBySlugPrefix(prefix: string): Promise<number> {
    const { count } = await this.prisma.db.workspace.deleteMany({
      where: { slug: { startsWith: prefix } },
    })

    return count
  }
}
