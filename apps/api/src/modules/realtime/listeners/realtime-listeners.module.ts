import { Module } from '@nestjs/common'
import { TasksModule } from '@modules/tracker/tasks'
import { RealtimeModule } from '../realtime.module'
import { TaskListener } from './task.listener'

@Module({
  imports: [RealtimeModule, TasksModule],
  providers: [TaskListener],
})
export class RealtimeListenersModule {}
