import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskTemplatesController } from './task-templates.controller'
import { TaskTemplatesService } from './task-templates.service'
import { TaskTemplateLabelsRepository } from './task-template-labels.repository'
import { TaskTemplatesRepository } from './task-templates.repository'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, LabelsModule, TasksModule],
  controllers: [TaskTemplatesController],
  providers: [
    TaskTemplatesRepository,
    TaskTemplateLabelsRepository,
    TaskTemplatesService,
  ],
})
export class TaskTemplatesModule {}
