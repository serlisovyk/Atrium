import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/tracker/projects'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { SprintsController } from './sprints.controller'
import { SprintsMcp } from './sprints.mcp'
import { SprintsLifecycleService } from './sprints-lifecycle.service'
import { SprintsLookupService } from './sprints-lookup.service'
import { SprintsService } from './sprints.service'
import { SprintsRepository } from './sprints.repository'

@Module({
  imports: [ProjectAccessModule, ProjectsModule, TaskCascadeModule],
  controllers: [SprintsController],
  providers: [
    SprintsRepository,
    SprintsService,
    SprintsLifecycleService,
    SprintsLookupService,
    SprintsMcp,
  ],
  exports: [SprintsService, SprintsLookupService],
})
export class SprintsModule {}
