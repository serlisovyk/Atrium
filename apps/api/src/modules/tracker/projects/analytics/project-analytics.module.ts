import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SprintsModule } from '@modules/tracker/sprints'
import { SprintChartsModule } from '@modules/tracker/sprints/charts'
import { StatusesModule } from '@modules/tracker/statuses'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskHistoryModule } from '@modules/tracker/tasks/history'
import { TimeEntriesModule } from '@modules/tracker/time-entries'
import { ProjectAnalyticsController } from './project-analytics.controller'
import { ProjectAnalyticsService } from './project-analytics.service'
import { ProjectWorkloadService } from './project-workload.service'

@Module({
  imports: [
    UsersModule,
    ProjectAccessModule,
    StatusesModule,
    TasksModule,
    TaskHistoryModule,
    TimeEntriesModule,
    SprintsModule,
    SprintChartsModule,
  ],
  controllers: [ProjectAnalyticsController],
  providers: [ProjectAnalyticsService, ProjectWorkloadService],
})
export class ProjectAnalyticsModule {}
