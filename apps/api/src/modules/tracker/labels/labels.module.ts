import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { LabelsController } from './labels.controller'
import { LabelsService } from './labels.service'
import { LabelsRepository } from './labels.repository'
import { TaskLabelsRepository } from './task-labels.repository'

@Module({
  imports: [RealtimeModule, ProjectAccessModule],
  controllers: [LabelsController],
  providers: [LabelsRepository, TaskLabelsRepository, LabelsService],
  exports: [LabelsService],
})
export class LabelsModule {}
