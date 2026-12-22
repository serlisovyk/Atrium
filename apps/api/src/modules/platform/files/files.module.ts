import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@common/throttler'
import { FileLinksModule } from './file-links.module'
import { FilesController } from './files.controller'
import { FileContentService } from './file-content.service'
import { FilesService } from './files.service'
import { FilesRepository } from './files.repository'
import { FileRemovalModule } from './removal'

@Module({
  imports: [ThrottlerModule, FileRemovalModule, FileLinksModule],
  controllers: [FilesController],
  providers: [FilesRepository, FileContentService, FilesService],
})
export class FilesModule {}
