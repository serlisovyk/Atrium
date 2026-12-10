import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { RealtimeModule } from '@modules/realtime'
import { BoardController } from './board.controller'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'
import { TaskHistoryModule } from './history'

@Module({
  imports: [RealtimeModule, ProjectsModule, TaskHistoryModule],
  controllers: [TasksController, BoardController],
  providers: [TasksService],
})
export class TasksModule {}
