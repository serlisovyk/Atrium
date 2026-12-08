import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { TaskHistoryModule } from '@modules/task-history'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'

@Module({
  imports: [ProjectsModule, TaskHistoryModule],
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}
