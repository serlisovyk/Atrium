import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'
import { BoardController } from './board'
import { TaskHistoryModule } from './history'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, TaskHistoryModule],
  controllers: [TasksController, BoardController],
  providers: [TasksService],
})
export class TasksModule {}
