import { Injectable } from '@nestjs/common'
import type { SearchQuery, SearchResponse, SearchTask } from '@atrium/shared'
import { toTaskKey } from '@modules/tracker/tasks'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { SearchRepository } from './search.repository'
import { parseSearchQuery, toFragment } from './search.utils'
import type { SearchTaskRow } from './search.types'

function toSearchTask(row: SearchTaskRow): SearchTask {
  const { id, number, title, projectKey, projectName, isArchived, headline } = row

  const { statusId, statusName, statusColor, statusCategory } = row

  return {
    id,
    number,
    key: toTaskKey(projectKey, number),
    title,
    status: {
      id: statusId,
      name: statusName,
      color: statusColor,
      category: statusCategory,
    },
    project: { key: projectKey, name: projectName },
    isArchived,
    fragment: toFragment(headline),
  }
}

@Injectable()
export class SearchService {
  constructor(private readonly searchRepository: SearchRepository) {}

  async search(
    context: WorkspaceContext,
    userId: string,
    query: SearchQuery,
  ): Promise<SearchResponse> {
    const { text, tsQuery, taskKey } = parseSearchQuery(query.q)

    if (tsQuery === null) return { tasks: [], projects: [] }

    const params = {
      scope: { visibility: context, userId },
      text,
      limit: query.limit,
    }

    const [tasks, projects] = await Promise.all([
      this.searchRepository.findTasks({ ...params, tsQuery, taskKey }),
      this.searchRepository.findProjects(params),
    ])

    return { tasks: tasks.map(toSearchTask), projects }
  }
}
