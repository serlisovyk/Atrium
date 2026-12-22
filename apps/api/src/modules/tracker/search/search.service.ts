import { Injectable } from '@nestjs/common'
import type { SearchQuery, SearchResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import { ProjectsService } from '@modules/tracker/projects'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { SearchRepository } from './search.repository'
import {
  parseSearchQuery,
  toSearchComment,
  toSearchProject,
  toSearchTask,
} from './search.utils'
import { NO_SEARCH_RESULTS } from './search.constants'

@Injectable()
export class SearchService {
  constructor(
    private readonly searchRepository: SearchRepository,
    private readonly usersService: UsersService,
    private readonly projectsService: ProjectsService,
  ) {}

  async search(
    context: WorkspaceContext,
    userId: string,
    query: SearchQuery,
  ): Promise<SearchResponse> {
    const { text, tsQuery, taskKey } = parseSearchQuery(query.searchTerm)

    if (tsQuery === null) return NO_SEARCH_RESULTS

    const params = {
      scope: { visibility: context, userId },
      text,
      limit: query.limit,
    }

    const [tasks, projects, comments] = await Promise.all([
      this.searchRepository.selectTasks({ ...params, tsQuery, taskKey }),
      this.searchRepository.selectProjects(params),
      this.searchRepository.selectComments({ ...params, tsQuery }),
    ])

    const authors = await this.usersService.findSummaryMap(
      comments.map(({ authorId }) => authorId),
    )

    const iconUrls = await this.projectsService.findIconUrls(
      context.workspace.id,
      projects.map(({ id }) => id),
    )

    return {
      tasks: tasks.map(toSearchTask),
      projects: projects.map((row) => toSearchProject(row, iconUrls)),
      comments: comments.map((row) => toSearchComment(row, authors)),
    }
  }
}
