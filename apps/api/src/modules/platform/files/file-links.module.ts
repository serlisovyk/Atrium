import { Module } from '@nestjs/common'
import { FileLinksService } from './file-links.service'

@Module({
  providers: [FileLinksService],
  exports: [FileLinksService],
})
export class FileLinksModule {}
