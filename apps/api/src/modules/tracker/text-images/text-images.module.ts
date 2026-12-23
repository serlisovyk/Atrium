import { Module } from '@nestjs/common'
import { TextImagesService } from './text-images.service'
import { TextImagesRepository } from './text-images.repository'

@Module({
  providers: [TextImagesRepository, TextImagesService],
  exports: [TextImagesService],
})
export class TextImagesModule {}
