import { Injectable } from '@nestjs/common'
import { WorkspaceAccessService } from '@modules/workspaces/access'
import { StorageService } from '@common/storage'
import { toPermanentKey } from '../files.utils'
import { FILE_CONFIRMATION_LEASE_MS, FILE_PENDING_TTL_MS } from '../files.constants'
import type { FileRow } from '../files.types'
import { FileCleanupRepository } from './file-cleanup.repository'
import { toObjectKeys } from './file-cleanup.utils'
import {
  ABANDONED_FILES_BATCH_SIZE,
  FILE_OBJECTS_LEFT_MESSAGE,
  FILE_REMOVAL_BATCH_SIZE,
} from './file-cleanup.constants'
import type { FileRemovalCount } from './file-cleanup.types'

@Injectable()
export class FileCleanupService {
  constructor(
    private readonly fileCleanupRepository: FileCleanupRepository,
    private readonly storageService: StorageService,
    private readonly workspaceAccessService: WorkspaceAccessService,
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

    await this.storageService.removeObject(file.key)
    await this.fileCleanupRepository.deleteManyByIds([id])

    return 1
  }

  async removeOfWorkspace(workspaceId: string, now: Date): Promise<number> {
    const { removed, failed } = await this.removeFilesOf(workspaceId, now)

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

    this.assertNothingLeft(failed)

    return removed
  }

  private async removeFilesOf(
    workspaceId: string,
    now: Date,
  ): Promise<FileRemovalCount> {
    const staleBefore = new Date(now.getTime() - FILE_CONFIRMATION_LEASE_MS)

    let afterId: string | undefined
    let removed = 0
    let failed = 0
    let hasMore = true

    while (hasMore) {
      const files = await this.fileCleanupRepository.selectOfWorkspace({
        workspaceId,
        staleBefore,
        afterId,
        take: FILE_REMOVAL_BATCH_SIZE,
      })

      const gone = await this.removeObjectsOf(files)

      removed += await this.fileCleanupRepository.deleteUnclaimed(
        gone.map(({ id }) => id),
        staleBefore,
      )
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
    for (const file of files) {
      await this.storageService.removeObject(file.key)
      await this.storageService.removeObject(toPermanentKey(file))
    }

    await this.fileCleanupRepository.deleteManyByIds(files.map(({ id }) => id))
  }
}
