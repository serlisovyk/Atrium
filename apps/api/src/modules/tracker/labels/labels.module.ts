import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { LabelsController } from './labels.controller'
import { LabelsService } from './labels.service'

@Module({
  imports: [RealtimeModule, ProjectAccessModule],
  controllers: [LabelsController],
  providers: [LabelsService],
  exports: [LabelsService],
})
export class LabelsModule {}
