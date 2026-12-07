import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/audit'
import { ProjectGuestsController } from './project-guests.controller'
import { ProjectGuestsService } from './project-guests.service'
import { ProjectsController } from './projects.controller'
import { ProjectsService } from './projects.service'

@Module({
  imports: [AuditModule],
  controllers: [ProjectsController, ProjectGuestsController],
  providers: [ProjectsService, ProjectGuestsService],
  exports: [ProjectsService],
})
export class ProjectsModule {}
