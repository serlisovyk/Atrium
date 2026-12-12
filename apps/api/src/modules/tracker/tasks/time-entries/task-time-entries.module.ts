import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { TimeEntriesModule } from '@modules/tracker/time-entries'
import { TasksModule } from '../tasks.module'
import { TaskTimeEntriesController } from './task-time-entries.controller'
import { TaskTimeEntriesService } from './task-time-entries.service'

@Module({
  imports: [RealtimeModule, ProjectAccessModule, TimeEntriesModule, TasksModule],
  controllers: [TaskTimeEntriesController],
  providers: [TaskTimeEntriesService],
})
export class TaskTimeEntriesModule {}
