import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { TaskHistoryModule } from '@modules/task-history'
import { StatusesController } from './statuses.controller'
import { StatusesService } from './statuses.service'

@Module({
  imports: [ProjectsModule, TaskHistoryModule],
  controllers: [StatusesController],
  providers: [StatusesService],
})
export class StatusesModule {}
