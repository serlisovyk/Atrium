import { Injectable } from '@nestjs/common'
import { TaskPurgeRepository } from './task-purge.repository'
import { TRASH_PURGE_BATCH_SIZE, TRASH_RETENTION_MS } from './task-purge.constants'

@Injectable()
export class TaskPurgeService {
  constructor(private readonly taskPurgeRepository: TaskPurgeRepository) {}

  async purgeExpired(): Promise<number> {
    const cutoff = new Date(Date.now() - TRASH_RETENTION_MS)

    let total = 0

    let hasMore = true

    while (hasMore) {
      const deleted = await this.taskPurgeRepository.deleteTrashedBefore(
        cutoff,
        TRASH_PURGE_BATCH_SIZE,
      )

      total += deleted

      hasMore = deleted === TRASH_PURGE_BATCH_SIZE
    }

    return total
  }
}
