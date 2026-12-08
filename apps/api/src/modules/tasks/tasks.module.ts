import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { TaskHistoryModule } from '@modules/task-history'
import { BoardController } from './board.controller'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'

@Module({
  imports: [ProjectsModule, TaskHistoryModule],
  controllers: [TasksController, BoardController],
  providers: [TasksService],
})
export class TasksModule {}
