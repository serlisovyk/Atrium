import { Module } from '@nestjs/common'
import { ProjectAccessModule } from '@modules/tracker/projects/access'
import { SprintsModule } from '@modules/tracker/sprints'
import { TasksModule } from '@modules/tracker/tasks'
import { TaskHistoryModule } from '@modules/tracker/tasks/history'
import { SprintChartsController } from './sprint-charts.controller'
import { SprintChartsService } from './sprint-charts.service'

@Module({
  imports: [ProjectAccessModule, SprintsModule, TasksModule, TaskHistoryModule],
  controllers: [SprintChartsController],
  providers: [SprintChartsService],
  exports: [SprintChartsService],
})
export class SprintChartsModule {}
