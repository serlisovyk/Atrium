import { Module } from '@nestjs/common'
import { FileLinksService } from './file-links.service'
import { FilesRepository } from './files.repository'

@Module({
  providers: [FilesRepository, FileLinksService],
  exports: [FileLinksService],
})
export class FileLinksModule {}
