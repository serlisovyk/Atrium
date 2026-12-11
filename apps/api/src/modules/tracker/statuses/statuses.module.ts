import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskHistoryModule } from '@modules/tracker/tasks/history'
import { StatusesController } from './statuses.controller'
import { StatusesService } from './statuses.service'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, TaskHistoryModule],
  controllers: [StatusesController],
  providers: [StatusesService],
  exports: [StatusesService],
})
export class StatusesModule {}
