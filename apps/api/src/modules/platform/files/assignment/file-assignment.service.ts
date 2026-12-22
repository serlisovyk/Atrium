import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common'
import { ERROR_CODE, FILE_STATUS } from '@atrium/shared'
import { FilesRepository } from '../files.repository'
import {
  FILE_NOT_CONFIRMED_MESSAGE,
  FILE_NOT_FOUND_MESSAGE,
  FILE_PURPOSE_MISMATCH_MESSAGE,
} from '../files.constants'
import { FileRemovalQueueService } from '../removal'
import type { TakenFile } from './file-assignment.types'

@Injectable()
export class FileAssignmentService {
  constructor(
    private readonly filesRepository: FilesRepository,
    private readonly fileRemovalQueueService: FileRemovalQueueService,
  ) {}

  async assertTakeable(taken: TakenFile): Promise<void> {
    const { purpose, ...lookup } = taken

    await this.filesRepository.lock(lookup.id)

    const file = await this.filesRepository.selectAssignable(lookup)

    if (!file || file.releasedAt) {
      throw new NotFoundException(FILE_NOT_FOUND_MESSAGE)
    }

    if (file.purpose !== purpose) {
      throw new UnprocessableEntityException({
        message: FILE_PURPOSE_MISMATCH_MESSAGE,
        code: ERROR_CODE.FILE_PURPOSE_MISMATCH,
      })
    }

    if (file.status !== FILE_STATUS.READY) {
      throw new UnprocessableEntityException({
        message: FILE_NOT_CONFIRMED_MESSAGE,
        code: ERROR_CODE.FILE_NOT_CONFIRMED,
      })
    }
  }

  async markAttached(id: string): Promise<void> {
    const isMarked = await this.filesRepository.updateAttachedAt(id, new Date())

    if (!isMarked) throw new NotFoundException(FILE_NOT_FOUND_MESSAGE)
  }

  release(id: string): Promise<void> {
    return this.filesRepository.updateReleasedAt(id, new Date())
  }

  queueRemoval(id: string): void {
    this.fileRemovalQueueService.enqueueReleased(id)
  }
}
