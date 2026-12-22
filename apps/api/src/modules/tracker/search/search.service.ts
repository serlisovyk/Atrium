import { Injectable } from '@nestjs/common'
import type { SearchQuery, SearchResponse } from '@atrium/shared'
import { UsersService } from '@modules/identity/users'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { SearchRepository } from './search.repository'
import { parseSearchQuery, toSearchComment, toSearchTask } from './search.utils'
import { NO_SEARCH_RESULTS } from './search.constants'

@Injectable()
export class SearchService {
  constructor(
    private readonly searchRepository: SearchRepository,
    private readonly usersService: UsersService,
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

    return {
      tasks: tasks.map(toSearchTask),
      projects,
      comments: comments.map((row) => toSearchComment(row, authors)),
    }
  }
}
