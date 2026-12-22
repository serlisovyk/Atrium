import { Module } from '@nestjs/common'
import { AuditModule } from '@modules/platform/audit'
import { FileAssignmentModule } from '@modules/platform/files/assignment'
import { ProjectsModule } from '../projects.module'
import { ProjectAccessModule } from '../access'
import { ProjectIconController } from './project-icon.controller'
import { ProjectIconService } from './project-icon.service'
import { ProjectIconRepository } from './project-icon.repository'
import { ProjectIconListener } from './listeners/project.listener'

@Module({
  imports: [AuditModule, FileAssignmentModule, ProjectAccessModule, ProjectsModule],
  controllers: [ProjectIconController],
  providers: [ProjectIconRepository, ProjectIconService, ProjectIconListener],
})
export class ProjectIconModule {}
