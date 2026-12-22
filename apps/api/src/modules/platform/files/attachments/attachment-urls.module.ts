import { Module } from '@nestjs/common'
import { FileLinksModule } from '../file-links.module'
import { AttachmentUrlsService } from './attachment-urls.service'

@Module({
  imports: [FileLinksModule],
  providers: [AttachmentUrlsService],
  exports: [AttachmentUrlsService],
})
export class AttachmentUrlsModule {}
