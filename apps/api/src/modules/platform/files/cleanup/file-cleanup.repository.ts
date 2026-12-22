import { Injectable } from '@nestjs/common'
import { FILE_STATUS } from '@atrium/shared'
import { PrismaService } from '@common/prisma'
import { FILE_SELECT } from '../files.constants'
import type { FileRow } from '../files.types'
import type { AbandonedFiles } from './file-cleanup.types'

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

  async deleteManyByIds(ids: string[]): Promise<void> {
    await this.prisma.db.file.deleteMany({ where: { id: { in: ids } } })
  }
}
