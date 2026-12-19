import { Module } from '@nestjs/common'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { LabelsController } from './labels.controller'
import { LabelsService } from './labels.service'
import { LabelsRepository } from './labels.repository'

@Module({
  imports: [ProjectAccessModule],
  controllers: [LabelsController],
  providers: [LabelsRepository, LabelsService],
  exports: [LabelsService],
})
export class LabelsModule {}
