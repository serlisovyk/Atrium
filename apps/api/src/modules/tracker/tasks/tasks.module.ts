import { Module } from '@nestjs/common'
import { SavedModule } from '@modules/activity/saved'
import { UsersModule } from '@modules/identity/users'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectsModule } from '@modules/tracker/projects'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SprintsModule } from '@modules/tracker/sprints'
import { StatusesModule } from '@modules/tracker/statuses'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TimeEntriesModule } from '@modules/tracker/time-entries'
import { TasksController } from './tasks.controller'
import { TasksMcp } from './tasks.mcp'
import { TasksEditConflictService } from './tasks-edit-conflict.service'
import { TasksMoveService } from './tasks-move.service'
import { TasksReadService } from './tasks-read.service'
import { TasksRelationsService } from './tasks-relations.service'
import { TasksService } from './tasks.service'
import { TasksRepository } from './tasks.repository'
import { BoardController, BoardMcp, BoardService } from './board'
import { TaskCascadeModule } from './cascade'
import { TaskHistoryModule } from './history'
import { TaskLinkingController, TaskLinkingService } from './linking'
import { TaskLinksModule } from './links'
import { MyTasksController, MyTasksService } from './my'
import { TaskReportsRepository, TaskReportsService } from './reports'
import { TaskTrashController, TaskTrashRepository, TaskTrashService } from './trash'
import { TaskWatchersModule } from './watchers'
import { TaskWatchingController, TaskWatchingService } from './watching'

@Module({
  imports: [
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
    SavedModule,
    TaskWatchersModule,
  ],
  controllers: [
    TasksController,
    BoardController,
    MyTasksController,
    TaskLinkingController,
    TaskTrashController,
    TaskWatchingController,
  ],
  providers: [
    TasksRepository,
    TasksService,
    TasksMoveService,
    TasksReadService,
    TasksEditConflictService,
    TaskReportsRepository,
    TaskReportsService,
    TasksRelationsService,
    BoardService,
    MyTasksService,
    TaskLinkingService,
    TaskTrashRepository,
    TaskTrashService,
    TaskWatchingService,
    TasksMcp,
    BoardMcp,
  ],
  exports: [TasksService, TasksReadService, TaskReportsService],
})
export class TasksModule {}
