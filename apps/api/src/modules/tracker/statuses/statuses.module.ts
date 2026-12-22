import { Module } from '@nestjs/common'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { StatusesController } from './statuses.controller'
import { StatusesMcp } from './statuses.mcp'
import { StatusesRemovalService } from './statuses-removal.service'
import { StatusesService } from './statuses.service'
import { StatusesRepository } from './statuses.repository'

@Module({
  imports: [ProjectAccessModule, TaskCascadeModule],
  controllers: [StatusesController],
  providers: [
    StatusesRepository,
    StatusesService,
    StatusesRemovalService,
    StatusesMcp,
  ],
  exports: [StatusesService],
})
export class StatusesModule {}
