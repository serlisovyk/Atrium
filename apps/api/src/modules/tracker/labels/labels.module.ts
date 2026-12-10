import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectsModule } from '@modules/tracker/projects'
import { LabelsController } from './labels.controller'
import { LabelsService } from './labels.service'

@Module({
  imports: [RealtimeModule, ProjectsModule],
  controllers: [LabelsController],
  providers: [LabelsService],
})
export class LabelsModule {}
