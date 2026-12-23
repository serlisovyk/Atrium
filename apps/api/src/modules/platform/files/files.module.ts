import { Module } from '@nestjs/common'
import { TextImagesModule } from '@modules/tracker/text-images'
import { ThrottlerModule } from '@common/throttler'
import { FileLinksModule } from './file-links.module'
import { FilesController } from './files.controller'
import { FileContentService } from './file-content.service'
import { FilesService } from './files.service'
import { WorkspaceFileLinksService } from './workspace-file-links.service'
import { FilesRepository } from './files.repository'
import { FileRemovalModule } from './removal'

@Module({
  imports: [ThrottlerModule, FileRemovalModule, FileLinksModule, TextImagesModule],
  controllers: [FilesController],
  providers: [
    FilesRepository,
    FileContentService,
    FilesService,
    WorkspaceFileLinksService,
  ],
})
export class FilesModule {}
