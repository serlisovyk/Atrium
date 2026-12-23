import { Injectable } from '@nestjs/common'
import { FILE_STATUS } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { lockFile, lockFiles } from '../files.sql'
import { FILE_BY_ID_ORDER, FILE_SELECT } from '../files.constants'
import type { FileRow } from '../files.types'
import {
  DETACHED_FILE_WHERE,
  TEXT_IMAGE_WHERE,
  UNUSED_FILE_WHERE,
} from './file-cleanup.constants'
import type {
  AbandonedFiles,
  FileBatch,
  UnusedFiles,
  WorkspaceFiles,
} from './file-cleanup.types'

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

  selectReleasedBatch({ afterId, take }: FileBatch): Promise<FileRow[]> {
    return this.prisma.db.file.findMany({
      where: {
        releasedAt: { not: null },
        id: afterId === undefined ? undefined : { gt: afterId },
      },
      select: FILE_SELECT,
      orderBy: [...FILE_BY_ID_ORDER],
      take,
    })
  }

  async selectUnusedIds(request: UnusedFiles): Promise<string[]> {
    const { createdBefore, afterId, take } = request

    const files = await this.prisma.db.file.findMany({
      where: {
        ...UNUSED_FILE_WHERE,
        createdAt: { lt: createdBefore },
        id: afterId === undefined ? undefined : { gt: afterId },
      },
      select: { id: true },
      orderBy: [...FILE_BY_ID_ORDER],
      take,
    })

    return files.map(({ id }) => id)
  }

  async selectTextImageIds(request: UnusedFiles): Promise<string[]> {
    const { createdBefore, afterId, take } = request

    const files = await this.prisma.db.file.findMany({
      where: {
        ...TEXT_IMAGE_WHERE,
        createdAt: { lt: createdBefore },
        id: afterId === undefined ? undefined : { gt: afterId },
      },
      select: { id: true },
      orderBy: [...FILE_BY_ID_ORDER],
      take,
    })

    return files.map(({ id }) => id)
  }

  async lockMany(ids: string[]): Promise<void> {
    await this.prisma.db.$queryRaw(lockFiles(ids))
  }

  async updateTextImagesReleased(ids: string[], releasedAt: Date): Promise<void> {
    await this.prisma.db.file.updateMany({
      where: { ...TEXT_IMAGE_WHERE, id: { in: ids } },
      data: { releasedAt },
    })
  }

  async lock(id: string): Promise<void> {
    await this.prisma.db.$queryRaw(lockFile(id))
  }

  async updateReleasedIfUnused(id: string, releasedAt: Date): Promise<void> {
    await this.prisma.db.file.updateMany({
      where: { ...UNUSED_FILE_WHERE, id },
      data: { releasedAt },
    })
  }

  async updateDetachedReleased(releasedAt: Date): Promise<void> {
    await this.prisma.db.file.updateMany({
      where: DETACHED_FILE_WHERE,
      data: { releasedAt },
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

  async deleteManyByIds(ids: string[]): Promise<number> {
    const { count } = await this.prisma.db.file.deleteMany({
      where: { id: { in: ids } },
    })

    return count
  }
}
