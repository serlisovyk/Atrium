import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TimeEntriesModule } from '@modules/tracker/time-entries'
import { TaskTimersService } from './task-timers.service'
import { TaskTimersRepository } from './task-timers.repository'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, TimeEntriesModule],
  providers: [TaskTimersRepository, TaskTimersService],
  exports: [TaskTimersService],
})
export class TaskTimersModule {}
