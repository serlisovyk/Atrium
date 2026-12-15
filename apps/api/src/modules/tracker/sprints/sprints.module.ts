import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/tracker/projects'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { SprintsController } from './sprints.controller'
import { SprintsService } from './sprints.service'
import { SprintsRepository } from './sprints.repository'

@Module({
  imports: [ProjectAccessModule, ProjectsModule, TaskCascadeModule],
  controllers: [SprintsController],
  providers: [SprintsRepository, SprintsService],
  exports: [SprintsService],
})
export class SprintsModule {}
