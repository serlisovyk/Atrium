import { Injectable } from '@nestjs/common'
import type {
  SearchComment,
  SearchQuery,
  SearchResponse,
  SearchTask,
} from '@atrium/shared'
import { toTaskKey } from '@modules/tracker/tasks'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { SearchRepository } from './search.repository'
import { parseSearchQuery, toFragment } from './search.utils'
import type { SearchCommentRow, SearchTaskRow } from './search.types'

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

function toSearchComment(row: SearchCommentRow): SearchComment {
  const { id, createdAt, authorId, authorName, taskNumber, taskTitle } = row

  const { projectKey, projectName, isArchived, headline } = row

  return {
    id,
    author: authorId && authorName ? { id: authorId, name: authorName } : null,
    createdAt: createdAt.toISOString(),
    task: {
      number: taskNumber,
      key: toTaskKey(projectKey, taskNumber),
      title: taskTitle,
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

    if (tsQuery === null) return { tasks: [], projects: [], comments: [] }

    const params = {
      scope: { visibility: context, userId },
      text,
      limit: query.limit,
    }

    const [tasks, projects, comments] = await Promise.all([
      this.searchRepository.findTasks({ ...params, tsQuery, taskKey }),
      this.searchRepository.findProjects(params),
      this.searchRepository.findComments({ ...params, tsQuery }),
    ])

    return {
      tasks: tasks.map(toSearchTask),
      projects,
      comments: comments.map(toSearchComment),
    }
  }
}
