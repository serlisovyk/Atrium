import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskTemplatesController } from './task-templates.controller'
import { TaskTemplatesService } from './task-templates.service'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, LabelsModule, TasksModule],
  controllers: [TaskTemplatesController],
  providers: [TaskTemplatesService],
})
export class TaskTemplatesModule {}
