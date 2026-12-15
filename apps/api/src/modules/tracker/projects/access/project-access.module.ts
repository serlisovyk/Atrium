import { Module } from '@nestjs/common'
import { ProjectAccessService } from './project-access.service'
import { ProjectAccessRepository } from './project-access.repository'

@Module({
  providers: [ProjectAccessRepository, ProjectAccessService],
  exports: [ProjectAccessService],
})
export class ProjectAccessModule {}
