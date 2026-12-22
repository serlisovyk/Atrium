import { Injectable } from '@nestjs/common'
import { StorageService } from '@common/storage'
import { toPermanentKey } from '../files.utils'
import { FILE_CONFIRMATION_LEASE_MS, FILE_PENDING_TTL_MS } from '../files.constants'
import type { FileRow } from '../files.types'
import { FileCleanupRepository } from './file-cleanup.repository'
import { ABANDONED_FILES_BATCH_SIZE } from './file-cleanup.constants'

@Injectable()
export class FileCleanupService {
  constructor(
    private readonly fileCleanupRepository: FileCleanupRepository,
    private readonly storageService: StorageService,
  ) {}

  async removeAbandoned(now: Date): Promise<number> {
    const createdBefore = new Date(now.getTime() - FILE_PENDING_TTL_MS)

    const staleBefore = new Date(now.getTime() - FILE_CONFIRMATION_LEASE_MS)

    let removed = 0
    let hasMore = true

    while (hasMore) {
      const files = await this.fileCleanupRepository.selectAbandoned({
        createdBefore,
        staleBefore,
        take: ABANDONED_FILES_BATCH_SIZE,
      })

      await this.removeBatch(files)

      removed += files.length
      hasMore = files.length === ABANDONED_FILES_BATCH_SIZE
    }

    return removed
  }

  private async removeBatch(files: FileRow[]): Promise<void> {
    for (const file of files) {
      await this.storageService.removeObject(file.key)
      await this.storageService.removeObject(toPermanentKey(file))
    }

    await this.fileCleanupRepository.deleteManyByIds(files.map(({ id }) => id))
  }
}
