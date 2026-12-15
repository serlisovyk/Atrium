import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { RealtimeModule } from '@modules/realtime'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectsModule } from '@modules/tracker/projects'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SprintsModule } from '@modules/tracker/sprints'
import { StatusesModule } from '@modules/tracker/statuses'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TimeEntriesModule } from '@modules/tracker/time-entries'
import { TasksController } from './tasks.controller'
import { TasksEventsService } from './tasks-events.service'
import { TasksMoveService } from './tasks-move.service'
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import { TasksStatsService } from './tasks-stats.service'
import { TasksService } from './tasks.service'
import { TasksRepository } from './tasks.repository'
import { BoardController, BoardService } from './board'
import { TaskCascadeModule } from './cascade'
import { TaskHistoryModule } from './history'
import { TaskLinkingController, TaskLinkingService } from './linking'
import { TaskLinksModule } from './links'
import { MyTasksController, MyTasksService } from './my'
import { TaskTrashController, TaskTrashService } from './trash'

@Module({
  imports: [
    RealtimeModule,
    UsersModule,
    ProjectAccessModule,
    ProjectsModule,
    StatusesModule,
    LabelsModule,
    SprintsModule,
    TimeEntriesModule,
    TaskTimersModule,
    TaskCascadeModule,
    TaskHistoryModule,
    TaskLinksModule,
  ],
  controllers: [
    TasksController,
    BoardController,
    MyTasksController,
    TaskLinkingController,
    TaskTrashController,
  ],
  providers: [
    TasksRepository,
    TasksService,
    TasksMoveService,
    TasksReadService,
    TasksStatsService,
    TasksRelationsService,
    TasksEventsService,
    BoardService,
    MyTasksService,
    TaskLinkingService,
    TaskTrashService,
  ],
  exports: [TasksService, TasksReadService, TasksStatsService],
})
export class TasksModule {}
