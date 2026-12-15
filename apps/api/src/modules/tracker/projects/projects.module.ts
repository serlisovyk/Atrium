import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { UsersModule } from '@modules/identity/users'
import { RealtimeModule } from '@modules/realtime'
import { LabelsModule } from '@modules/tracker/labels'
import { StatusesModule } from '@modules/tracker/statuses'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { ProjectsController } from './projects.controller'
import { ProjectsService } from './projects.service'
import { ProjectAccessModule } from './access'
import { ProjectGuestsController, ProjectGuestsService } from './guests'
import { ProjectGuestsRepository } from './guests/project-guests.repository'
import { ProjectsRepository } from './projects.repository'

@Module({
  imports: [
    RealtimeModule,
    AuditModule,
    UsersModule,
    TaskCascadeModule,
    ProjectAccessModule,
    StatusesModule,
    LabelsModule,
    TaskTimersModule,
  ],
  controllers: [ProjectsController, ProjectGuestsController],
  providers: [
    ProjectsRepository,
    ProjectsService,
    ProjectGuestsRepository,
    ProjectGuestsService,
  ],
  exports: [ProjectsService, ProjectGuestsService],
})
export class ProjectsModule {}
