import { Module } from '@nestjs/common'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TasksModule } from '../tasks.module'
import { TaskTimerController } from './task-timer.controller'
import { TaskTimerService } from './task-timer.service'

@Module({
  imports: [ProjectAccessModule, TaskTimersModule, TasksModule],
  controllers: [TaskTimerController],
  providers: [TaskTimerService],
})
export class TaskTimerModule {}
