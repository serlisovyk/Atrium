import { BullModule } from '@nestjs/bullmq'
import { Module } from '@nestjs/common'
import { FileCleanupModule } from '../cleanup'
import { FileRemovalQueueService } from './file-removal-queue.service'
import { FILE_REMOVAL_QUEUE } from './file-removal.constants'
import { FileRemovalProcessor } from './file-removal.processor'
import { DeletedAttachmentsListener } from './listeners/deletion.listener'
import { WorkspaceFilesListener } from './listeners/workspace.listener'

@Module({
  imports: [
    BullModule.registerQueue({ name: FILE_REMOVAL_QUEUE }),
    FileCleanupModule,
  ],
  providers: [
    FileRemovalQueueService,
    FileRemovalProcessor,
    WorkspaceFilesListener,
    DeletedAttachmentsListener,
  ],
  exports: [FileRemovalQueueService],
})
export class FileRemovalModule {}
