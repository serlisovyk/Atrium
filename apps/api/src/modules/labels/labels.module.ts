import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { RealtimeModule } from '@modules/realtime'
import { LabelsController } from './labels.controller'
import { LabelsService } from './labels.service'

@Module({
  imports: [RealtimeModule, ProjectsModule],
  controllers: [LabelsController],
  providers: [LabelsService],
})
export class LabelsModule {}
