import { Module } from '@nestjs/common'
import { SavedModule } from '@modules/activity/saved'
import { UsersModule } from '@modules/identity/users'
import { AuditModule } from '@modules/platform/audit'
import { AvatarUrlsModule } from '@modules/platform/files/avatars'
import { IconUrlsModule } from '@modules/platform/files/icons'
import { LabelsModule } from '@modules/tracker/labels'
import { StatusesModule } from '@modules/tracker/statuses'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { ProjectsController } from './projects.controller'
import { ProjectsMcp } from './projects.mcp'
import { ProjectsArchiveService } from './projects-archive.service'
import { ProjectsSetupService } from './projects-setup.service'
import { ProjectsService } from './projects.service'
import { ProjectsRepository } from './projects.repository'
import { ProjectAccessModule } from './access'
import {
  ProjectGuestsController,
  ProjectGuestsMcp,
  ProjectGuestsService,
} from './guests'

@Module({
  imports: [
    AvatarUrlsModule,
    IconUrlsModule,
    AuditModule,
    UsersModule,
    TaskCascadeModule,
    ProjectAccessModule,
    StatusesModule,
    LabelsModule,
    TaskTimersModule,
    SavedModule,
  ],
  controllers: [ProjectsController, ProjectGuestsController],
  providers: [
    ProjectsRepository,
    ProjectsService,
    ProjectsArchiveService,
    ProjectsSetupService,
    ProjectGuestsService,
    ProjectsMcp,
    ProjectGuestsMcp,
  ],
  exports: [ProjectsService, ProjectGuestsService],
})
export class ProjectsModule {}
