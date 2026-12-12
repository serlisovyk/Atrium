import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { TimeEntriesModule } from '@modules/tracker/time-entries'
import { TaskTimersService } from './task-timers.service'

@Module({
  imports: [RealtimeModule, TimeEntriesModule],
  providers: [TaskTimersService],
  exports: [TaskTimersService],
})
export class TaskTimersModule {}
