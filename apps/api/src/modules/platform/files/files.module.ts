import { Module } from '@nestjs/common'
import { ThrottlerModule } from '@common/throttler'
import { FilesController } from './files.controller'
import { FileContentService } from './file-content.service'
import { FilesService } from './files.service'
import { FilesRepository } from './files.repository'

@Module({
  imports: [ThrottlerModule],
  controllers: [FilesController],
  providers: [FilesRepository, FileContentService, FilesService],
})
export class FilesModule {}
