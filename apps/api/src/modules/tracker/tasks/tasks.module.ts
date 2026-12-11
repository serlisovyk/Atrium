import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { StatusesModule } from '@modules/tracker/statuses'
import { TasksController } from './tasks.controller'
import { TasksService } from './tasks.service'
import { BoardController } from './board'
import { TaskHistoryModule } from './history'

@Module({
  imports: [
    RealtimeModule,
    ProjectAccessModule,
    StatusesModule,
    LabelsModule,
    TaskHistoryModule,
  ],
  controllers: [TasksController, BoardController],
  providers: [TasksService],
})
export class TasksModule {}
