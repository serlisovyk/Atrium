import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectsModule } from '@modules/projects'
import { TaskHistoryModule } from '@modules/task-history'
import { BoardController } from './board.controller'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'

@Module({
  imports: [RealtimeModule, ProjectsModule, TaskHistoryModule],
  controllers: [TasksController, BoardController],
  providers: [TasksService],
})
export class TasksModule {}
