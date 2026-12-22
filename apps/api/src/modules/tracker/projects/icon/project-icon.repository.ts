import { Injectable } from '@nestjs/common'
import type { LockedIcon } from '@modules/platform/files/icons'
import { PrismaService } from '@common/prisma'
import { PROJECT_WITH_ICON_SELECT } from '../projects.constants'
import type { ProjectWithIconRow } from '../projects.types'
import { lockProjectIcon } from './project-icon.sql'

@Injectable()
export class ProjectIconRepository {
  constructor(private readonly prisma: PrismaService) {}

  async lockIcon(id: string): Promise<LockedIcon | null> {
    const [row] = await this.prisma.db.$queryRaw<LockedIcon[]>(lockProjectIcon(id))

    return row ?? null
  }

  updateIconFile(
    id: string,
    iconFileId: string | null,
  ): Promise<ProjectWithIconRow> {
    return this.prisma.db.project.update({
      where: { id },
      data: { iconFileId },
      select: PROJECT_WITH_ICON_SELECT,
    })
  }
}
