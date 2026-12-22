import { Module } from '@nestjs/common'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectsModule } from '@modules/tracker/projects'
import { ProjectAnalyticsModule } from '@modules/tracker/projects/analytics'
import { ProjectIconModule } from '@modules/tracker/projects/icon'
import { SampleProjectModule } from '@modules/tracker/projects/sample'
import { TimeReportModule } from '@modules/tracker/projects/time-report'
import { SearchModule } from '@modules/tracker/search'
import { SprintsModule } from '@modules/tracker/sprints'
import { SprintChartsModule } from '@modules/tracker/sprints/charts'
import { StatusesModule } from '@modules/tracker/statuses'
import { TaskTimersModule } from '@modules/tracker/task-timers'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskAttachmentsModule } from '@modules/tracker/tasks/attachments'
import { TaskCommentsModule } from '@modules/tracker/tasks/comments'
import { TaskFeedModule } from '@modules/tracker/tasks/feed'
import { TaskTemplatesModule } from '@modules/tracker/tasks/templates'
import { TaskTimeEntriesModule } from '@modules/tracker/tasks/time-entries'
import { TaskTimerModule } from '@modules/tracker/tasks/timer'
import { TimeEntriesModule } from '@modules/tracker/time-entries'

@Module({
  imports: [
    ProjectsModule,
    ProjectAnalyticsModule,
    ProjectIconModule,
    TimeReportModule,
    StatusesModule,
    LabelsModule,
    SprintsModule,
    SprintChartsModule,
    TimeEntriesModule,
    TaskTimersModule,
    TasksModule,
    TaskCommentsModule,
    TaskAttachmentsModule,
    TaskFeedModule,
    SearchModule,
    SampleProjectModule,
    TaskTemplatesModule,
    TaskTimeEntriesModule,
    TaskTimerModule,
  ],
})
export class TrackerModule {}
