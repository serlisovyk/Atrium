import { Module } from '@nestjs/common'
import { TaskWatchersService } from './task-watchers.service'
import { TaskWatchersRepository } from './task-watchers.repository'

@Module({
  providers: [TaskWatchersRepository, TaskWatchersService],
  exports: [TaskWatchersService],
})
export class TaskWatchersModule {}
