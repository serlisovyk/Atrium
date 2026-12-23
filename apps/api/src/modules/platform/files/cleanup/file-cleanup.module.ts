import { Module } from '@nestjs/common'
import { TextImagesModule } from '@modules/tracker/text-images'
import { FileCleanupService } from './file-cleanup.service'
import { FileCleanupRepository } from './file-cleanup.repository'

@Module({
  imports: [TextImagesModule],
  providers: [FileCleanupRepository, FileCleanupService],
  exports: [FileCleanupService],
})
export class FileCleanupModule {}
