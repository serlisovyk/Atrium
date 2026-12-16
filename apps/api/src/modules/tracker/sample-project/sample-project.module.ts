import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { LabelsModule } from '@modules/tracker/labels'
import { ProjectsModule } from '@modules/tracker/projects'
import { StatusesModule } from '@modules/tracker/statuses'
import { TasksModule } from '@modules/tracker/tasks'
import { SampleProjectController } from './sample-project.controller'
import { SampleProjectService } from './sample-project.service'

@Module({
  imports: [UsersModule, ProjectsModule, StatusesModule, LabelsModule, TasksModule],
  controllers: [SampleProjectController],
  providers: [SampleProjectService],
})
export class SampleProjectModule {}
