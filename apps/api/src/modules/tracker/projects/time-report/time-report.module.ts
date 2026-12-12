import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SprintsModule } from '@modules/tracker/sprints'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskHistoryModule } from '@modules/tracker/tasks/history'
import { TimeEntriesModule } from '@modules/tracker/time-entries'
import { TimeReportController } from './time-report.controller'
import { TimeReportService } from './time-report.service'

@Module({
  imports: [
    UsersModule,
    ProjectAccessModule,
    SprintsModule,
    TasksModule,
    TaskHistoryModule,
    TimeEntriesModule,
  ],
  controllers: [TimeReportController],
  providers: [TimeReportService],
})
export class TimeReportModule {}
