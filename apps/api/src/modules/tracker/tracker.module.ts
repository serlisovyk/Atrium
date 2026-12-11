import { Module } from '@nestjs/common'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectsModule } from '@modules/tracker/projects'
import { SprintsModule } from '@modules/tracker/sprints'
import { SprintChartsModule } from '@modules/tracker/sprints/charts'
import { StatusesModule } from '@modules/tracker/statuses'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskCommentsModule } from '@modules/tracker/tasks/comments'
import { TaskFeedModule } from '@modules/tracker/tasks/feed'

@Module({
  imports: [
    ProjectsModule,
    StatusesModule,
    LabelsModule,
    SprintsModule,
    SprintChartsModule,
    TasksModule,
    TaskCommentsModule,
    TaskFeedModule,
  ],
})
export class TrackerModule {}
