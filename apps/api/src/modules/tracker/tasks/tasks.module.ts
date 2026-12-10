import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectsModule } from '@modules/tracker/projects'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'
import { BoardController } from './board'
import { TaskHistoryModule } from './history'

@Module({
  imports: [RealtimeModule, ProjectsModule, TaskHistoryModule],
  controllers: [TasksController, BoardController],
  providers: [TasksService],
})
export class TasksModule {}
