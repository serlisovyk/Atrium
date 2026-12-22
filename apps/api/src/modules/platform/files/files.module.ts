import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@common/throttler'
import { FilesController } from './files.controller'
import { FileContentService } from './file-content.service'
import { FileLinksService } from './file-links.service'
import { FilesService } from './files.service'
import { FilesRepository } from './files.repository'
import { FileRemovalModule } from './removal'

@Module({
  imports: [ThrottlerModule, FileRemovalModule],
  controllers: [FilesController],
  providers: [FilesRepository, FileContentService, FileLinksService, FilesService],
})
export class FilesModule {}
