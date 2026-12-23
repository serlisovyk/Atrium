import { Injectable } from '@nestjs/common'
import { TextImagesService } from '@modules/tracker/text-images'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { PrismaService } from '@common/prisma'
import { StorageService } from '@common/storage'
import { toObjectKeys } from '../files.utils'
import {
  FILE_CONFIRMATION_LEASE_MS,
  FILE_PENDING_TTL_MS,
  FILE_UNUSED_TTL_MS,
  TEXT_IMAGE_UNUSED_TTL_MS,
} from '../files.constants'
import type { FileRow } from '../files.types'
import { FileCleanupRepository } from './file-cleanup.repository'
import {
  ABANDONED_FILES_BATCH_SIZE,
  FILE_OBJECTS_LEFT_MESSAGE,
  FILE_REMOVAL_BATCH_SIZE,
} from './file-cleanup.constants'
import type { FileRemovalCount } from './file-cleanup.types'

@Injectable()
export class FileCleanupService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileCleanupRepository: FileCleanupRepository,
    private readonly storageService: StorageService,
    private readonly workspaceAccessService: WorkspaceAccessService,
    private readonly textImagesService: TextImagesService,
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

  async removeReleased(id: string): Promise<number> {
    const file = await this.fileCleanupRepository.selectReleased(id)

    if (!file) return 0

    await this.removeEachObject(file)
    await this.fileCleanupRepository.deleteManyByIds([id])

    return 1
  }

  async removeOfWorkspace(workspaceId: string, now: Date): Promise<number> {
    const { removed, failed } = await this.removeFilesOf(workspaceId, now)

    this.assertNothingLeft(failed)

    return removed
  }

  async removeDetached(): Promise<number> {
    await this.fileCleanupRepository.updateDetachedReleased(new Date())

    const { removed, failed } = await this.removeAllReleased()

    this.assertNothingLeft(failed)

    return removed
  }

  async removeOrphaned(now: Date): Promise<number> {
    const workspaceIds = await this.fileCleanupRepository.selectWorkspaceIds()

    const existingIds = new Set(
      await this.workspaceAccessService.findExistingIds(workspaceIds),
    )

    const orphanedIds = workspaceIds.filter((id) => !existingIds.has(id))

    let removed = 0
    let failed = 0

    for (const workspaceId of orphanedIds) {
      const count = await this.removeFilesOf(workspaceId, now)

      removed += count.removed
      failed += count.failed
    }

    await this.releaseUnused(now)
    await this.releaseUnwrittenImages(now)
    await this.fileCleanupRepository.updateDetachedReleased(now)

    const released = await this.removeAllReleased()

    this.assertNothingLeft(failed + released.failed)

    return removed + released.removed
  }

  private removeAllReleased(): Promise<FileRemovalCount> {
    return this.removeInBatches(
      (afterId) =>
        this.fileCleanupRepository.selectReleasedBatch({
          afterId,
          take: FILE_REMOVAL_BATCH_SIZE,
        }),
      (ids) => this.fileCleanupRepository.deleteManyByIds(ids),
    )
  }

  private async releaseUnused(now: Date): Promise<void> {
    const createdBefore = new Date(now.getTime() - FILE_UNUSED_TTL_MS)

    let afterId: string | undefined
    let hasMore = true

    while (hasMore) {
      const ids = await this.fileCleanupRepository.selectUnusedIds({
        createdBefore,
        afterId,
        take: FILE_REMOVAL_BATCH_SIZE,
      })

      for (const id of ids) await this.releaseIfUnused(id, now)

      afterId = ids.at(-1)
      hasMore = ids.length === FILE_REMOVAL_BATCH_SIZE
    }
  }

  private releaseIfUnused(id: string, releasedAt: Date): Promise<void> {
    return this.prisma.runTransaction(async () => {
      await this.fileCleanupRepository.lock(id)
      await this.fileCleanupRepository.updateReleasedIfUnused(id, releasedAt)
    })
  }

  private async releaseUnwrittenImages(now: Date): Promise<void> {
    const createdBefore = new Date(now.getTime() - TEXT_IMAGE_UNUSED_TTL_MS)

    let afterId: string | undefined
    let hasMore = true

    while (hasMore) {
      const ids = await this.fileCleanupRepository.selectTextImageIds({
        createdBefore,
        afterId,
        take: FILE_REMOVAL_BATCH_SIZE,
      })

      const unwrittenIds = await this.findUnwritten(ids)

      if (unwrittenIds.length > 0) {
        await this.releaseStillUnwritten(unwrittenIds, now)
      }

      afterId = ids.at(-1)
      hasMore = ids.length === FILE_REMOVAL_BATCH_SIZE
    }
  }

  private releaseStillUnwritten(ids: string[], releasedAt: Date): Promise<void> {
    return this.prisma.runTransaction(async () => {
      await this.fileCleanupRepository.lockMany(ids)

      const unwrittenIds = await this.findUnwritten(ids)

      await this.fileCleanupRepository.updateTextImagesReleased(
        unwrittenIds,
        releasedAt,
      )
    })
  }

  private async findUnwritten(ids: string[]): Promise<string[]> {
    const writtenIds = new Set(await this.textImagesService.findReferencedIds(ids))

    return ids.filter((id) => !writtenIds.has(id))
  }

  private removeFilesOf(workspaceId: string, now: Date): Promise<FileRemovalCount> {
    const staleBefore = new Date(now.getTime() - FILE_CONFIRMATION_LEASE_MS)

    return this.removeInBatches(
      (afterId) =>
        this.fileCleanupRepository.selectOfWorkspace({
          workspaceId,
          staleBefore,
          afterId,
          take: FILE_REMOVAL_BATCH_SIZE,
        }),
      (ids) => this.fileCleanupRepository.deleteUnclaimed(ids, staleBefore),
    )
  }

  private async removeInBatches(
    select: (afterId: string | undefined) => Promise<FileRow[]>,
    remove: (ids: string[]) => Promise<number>,
  ): Promise<FileRemovalCount> {
    let afterId: string | undefined
    let removed = 0
    let failed = 0
    let hasMore = true

    while (hasMore) {
      const files = await select(afterId)

      const gone = await this.removeObjectsOf(files)

      removed += await remove(gone.map(({ id }) => id))
      failed += files.length - gone.length
      afterId = files.at(-1)?.id
      hasMore = files.length === FILE_REMOVAL_BATCH_SIZE
    }

    return { removed, failed }
  }

  private async removeObjectsOf(files: FileRow[]): Promise<FileRow[]> {
    const keys = files.flatMap(toObjectKeys)

    const failedKeys = new Set(await this.storageService.removeObjects(keys))

    return files.filter((file) =>
      toObjectKeys(file).every((key) => !failedKeys.has(key)),
    )
  }

  private assertNothingLeft(failed: number): void {
    if (failed > 0) throw new Error(`${FILE_OBJECTS_LEFT_MESSAGE}: ${failed}`)
  }

  private async removeBatch(files: FileRow[]): Promise<void> {
    for (const file of files) await this.removeEachObject(file)

    await this.fileCleanupRepository.deleteManyByIds(files.map(({ id }) => id))
  }

  private async removeEachObject(file: FileRow): Promise<void> {
    for (const key of toObjectKeys(file)) {
      await this.storageService.removeObject(key)
    }
  }
}
