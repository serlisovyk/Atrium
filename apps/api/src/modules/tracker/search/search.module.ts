import { Module } from '@nestjs/common'
import { UsersModule } from '@modules/identity/users'
import { ProjectsModule } from '@modules/tracker/projects'
import { SearchController } from './search.controller'
import { SearchService } from './search.service'
import { SearchRepository } from './search.repository'

@Module({
  imports: [UsersModule, ProjectsModule],
  controllers: [SearchController],
  providers: [SearchRepository, SearchService],
})
export class SearchModule {}
