import { Module } from '@nestjs/common'
import { ProjectsModule } from '@modules/projects'
import { StatusesController } from './statuses.controller'
import { StatusesService } from './statuses.service'

@Module({
  imports: [ProjectsModule],
  controllers: [StatusesController],
  providers: [StatusesService],
})
export class StatusesModule {}
