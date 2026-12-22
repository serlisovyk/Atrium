import { Injectable } from '@nestjs/common'
import { FILE_STATUS } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { FILE_BY_ID_ORDER, FILE_SELECT } from '../files.constants'
import type { FileRow } from '../files.types'
import type { AbandonedFiles, WorkspaceFiles } from './file-cleanup.types'

@Injectable()
export class FileCleanupRepository {
  constructor(private readonly prisma: PrismaService) {}

  selectAbandoned(request: AbandonedFiles): Promise<FileRow[]> {
    const { createdBefore, staleBefore, take } = request

    return this.prisma.db.file.findMany({
      where: {
        status: FILE_STATUS.PENDING,
        createdAt: { lt: createdBefore },
        OR: [{ claimedAt: null }, { claimedAt: { lt: staleBefore } }],
      },
      select: FILE_SELECT,
      take,
    })
  }

  selectReleased(id: string): Promise<FileRow | null> {
    return this.prisma.db.file.findFirst({
      where: { id, releasedAt: { not: null } },
      select: FILE_SELECT,
    })
  }

  selectOfWorkspace(request: WorkspaceFiles): Promise<FileRow[]> {
    const { workspaceId, staleBefore, afterId, take } = request

    return this.prisma.db.file.findMany({
      where: {
        workspaceId,
        id: afterId === undefined ? undefined : { gt: afterId },
        OR: [{ claimedAt: null }, { claimedAt: { lt: staleBefore } }],
      },
      select: FILE_SELECT,
      orderBy: [...FILE_BY_ID_ORDER],
      take,
    })
  }

  async selectWorkspaceIds(): Promise<string[]> {
    const groups = await this.prisma.db.file.groupBy({
      by: ['workspaceId'],
      where: { workspaceId: { not: null } },
    })

    return groups.flatMap(({ workspaceId }) => workspaceId ?? [])
  }

  async deleteUnclaimed(ids: string[], staleBefore: Date): Promise<number> {
    const { count } = await this.prisma.db.file.deleteMany({
      where: {
        id: { in: ids },
        OR: [{ claimedAt: null }, { claimedAt: { lt: staleBefore } }],
      },
    })

    return count
  }

  async deleteManyByIds(ids: string[]): Promise<void> {
    await this.prisma.db.file.deleteMany({ where: { id: { in: ids } } })
  }
}
