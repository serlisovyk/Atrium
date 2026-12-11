import { Module } from '@nestjs/common'
import { RealtimeModule } from '@modules/realtime'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectsModule } from '@modules/tracker/projects'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { StatusesModule } from '@modules/tracker/statuses'
import { TasksController } from './tasks.controller'
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import { TasksService } from './tasks.service'
import { BoardController, BoardService } from './board'
import { TaskHistoryModule } from './history'

@Module({
  imports: [
    RealtimeModule,
    ProjectAccessModule,
    ProjectsModule,
    StatusesModule,
    LabelsModule,
    TaskHistoryModule,
  ],
  controllers: [TasksController, BoardController],
  providers: [TasksService, TasksReadService, TasksRelationsService, BoardService],
  exports: [TasksReadService],
})
export class TasksModule {}
