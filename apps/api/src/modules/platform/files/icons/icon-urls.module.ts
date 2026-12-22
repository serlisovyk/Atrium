import { Module } from '@nestjs/common'
import { FileLinksModule } from '../file-links.module'
import { IconUrlsService } from './icon-urls.service'

@Module({
  imports: [FileLinksModule],
  providers: [IconUrlsService],
  exports: [IconUrlsService],
})
export class IconUrlsModule {}
