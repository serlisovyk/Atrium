import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { RealtimeModule } from '@modules/realtime'
import { LabelsModule } from '@modules/tracker/labels'
import { StatusesModule } from '@modules/tracker/statuses'
import { TaskHistoryModule } from '@modules/tracker/tasks/history'
import { ProjectsController } from './projects.controller'
import { ProjectsService } from './projects.service'
import { ProjectAccessModule } from './access'
import { ProjectGuestsController, ProjectGuestsService } from './guests'

@Module({
  imports: [
    RealtimeModule,
    AuditModule,
    TaskHistoryModule,
    ProjectAccessModule,
    StatusesModule,
    LabelsModule,
  ],
  controllers: [ProjectsController, ProjectGuestsController],
  providers: [ProjectsService, ProjectGuestsService],
  exports: [ProjectsService, ProjectGuestsService],
})
export class ProjectsModule {}
