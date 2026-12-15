import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskCascadeModule } from '@modules/tracker/tasks/cascade'
import { StatusesController } from './statuses.controller'
import { StatusesService } from './statuses.service'
import { StatusesRepository } from './statuses.repository'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, TaskCascadeModule],
  controllers: [StatusesController],
  providers: [StatusesRepository, StatusesService],
  exports: [StatusesService],
})
export class StatusesModule {}
