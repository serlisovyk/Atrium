import { Injectable } from '@nestjs/common'
import type { UpdateWorkspaceRequest } from '@atrium/shared'
import type { IconFile, LockedIcon } from '@modules/platform/files/icons'
import {
  WORKSPACE_SELECT,
  WORKSPACE_WITH_ICON_SELECT,
  type WorkspaceRow,
  type WorkspaceWithIconRow,
} from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { lockWorkspaceIcon, lockWorkspaceRows } from './workspaces.sql'
import { WORKSPACE_ICON_SELECT } from './workspaces.constants'
import type { NewWorkspace, RemovedWorkspace } from './workspaces.types'

@Injectable()
export class WorkspacesRepository {
  constructor(private readonly prisma: PrismaService) {}

  insert(data: NewWorkspace): Promise<WorkspaceRow> {
    return this.prisma.db.workspace.create({ data, select: WORKSPACE_SELECT })
  }

  updateSettings(
    id: string,
    changes: UpdateWorkspaceRequest,
  ): Promise<WorkspaceWithIconRow> {
    return this.prisma.db.workspace.update({
      where: { id },
      data: changes,
      select: WORKSPACE_WITH_ICON_SELECT,
    })
  }

  async selectIconFile(id: string): Promise<IconFile | null> {
    const workspace = await this.prisma.db.workspace.findUnique({
      where: { id },
      select: WORKSPACE_ICON_SELECT,
    })

    return workspace?.iconFile ?? null
  }

  async lockIcon(id: string): Promise<LockedIcon | null> {
    const [row] = await this.prisma.db.$queryRaw<LockedIcon[]>(lockWorkspaceIcon(id))

    return row ?? null
  }

  async updateIconFile(id: string, iconFileId: string | null): Promise<void> {
    await this.prisma.db.workspace.update({
      where: { id },
      data: { iconFileId },
      select: { id: true },
    })
  }

  lockRows(ids: readonly string[]): Promise<RemovedWorkspace[]> {
    return this.prisma.db.$queryRaw<RemovedWorkspace[]>(lockWorkspaceRows(ids))
  }

  async delete(id: string): Promise<void> {
    await this.prisma.db.workspace.delete({ where: { id } })
  }
}
