import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { RealtimeModule } from '@modules/realtime'
import { TaskHistoryModule } from '@modules/tasks/history'
import { ProjectGuestsController } from './project-guests.controller'
import { ProjectsController } from './projects.controller'
import { ProjectGuestsService } from './project-guests.service'
import { ProjectsService } from './projects.service'

@Module({
  imports: [RealtimeModule, AuditModule, TaskHistoryModule],
  controllers: [ProjectsController, ProjectGuestsController],
  providers: [ProjectsService, ProjectGuestsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
