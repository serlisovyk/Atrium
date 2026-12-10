import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { RealtimeModule } from '@modules/realtime'
import { TaskHistoryModule } from '@modules/tasks/history'
import { StatusesController } from './statuses.controller'
import { StatusesService } from './statuses.service'

@Module({
  imports: [RealtimeModule, ProjectsModule, TaskHistoryModule],
  controllers: [StatusesController],
  providers: [StatusesService],
})
export class StatusesModule {}
