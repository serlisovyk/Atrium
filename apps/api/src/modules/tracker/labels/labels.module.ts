import { Module } from '@nestjs/common'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { LabelsController } from './labels.controller'
import { LabelsMcp } from './labels.mcp'
import { LabelsService } from './labels.service'
import { LabelsRepository } from './labels.repository'

@Module({
  imports: [ProjectAccessModule],
  controllers: [LabelsController],
  providers: [LabelsRepository, LabelsService, LabelsMcp],
  exports: [LabelsService],
})
export class LabelsModule {}
