import { Module } from '@nestjs/common'
import { FileLinksModule } from '../file-links.module'
import { AvatarUrlsService } from './avatar-urls.service'

@Module({
  imports: [FileLinksModule],
  providers: [AvatarUrlsService],
  exports: [AvatarUrlsService],
})
export class AvatarUrlsModule {}
