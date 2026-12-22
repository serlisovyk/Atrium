import { Module } from '@nestjs/common'
import { FileCleanupService } from './file-cleanup.service'
import { FileCleanupRepository } from './file-cleanup.repository'

@Module({
  providers: [FileCleanupRepository, FileCleanupService],
  exports: [FileCleanupService],
})
export class FileCleanupModule {}
