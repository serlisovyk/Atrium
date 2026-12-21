import { Module } from '@nestjs/common'
import { TaskRemindersService } from './task-reminders.service'
import { TaskRemindersRepository } from './task-reminders.repository'

@Module({
  providers: [TaskRemindersRepository, TaskRemindersService],
  exports: [TaskRemindersService],
})
export class TaskRemindersModule {}
