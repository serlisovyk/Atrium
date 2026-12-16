import type { StatusCategory, StatusColor } from '@atrium/shared'
import type { ProjectVisibility } from '@modules/tracker/projects/access'

export interface SearchTaskKey {
  projectKey: string
  number: number
}

export interface ParsedSearch {
  text: string
  tsQuery: string | null
  taskKey: SearchTaskKey | null
}

export interface SearchScope {
  visibility: ProjectVisibility
  userId: string
}

export interface SearchQueryParams {
  scope: SearchScope
  text: string
  limit: number
}

export interface SearchWordsParams extends SearchQueryParams {
  tsQuery: string
}

export interface SearchTasksParams extends SearchWordsParams {
  taskKey: SearchTaskKey | null
}

export interface SearchTaskRow {
  id: string
  number: number
  title: string
  projectKey: string
  projectName: string
  isArchived: boolean
  statusId: string
  statusName: string
  statusColor: StatusColor
  statusCategory: StatusCategory
  headline: string
}

export interface SearchProjectRow {
  id: string
  key: string
  name: string
  isArchived: boolean
}

export interface SearchCommentRow {
  id: string
  createdAt: Date
  authorId: string | null
  authorName: string | null
  taskNumber: number
  taskTitle: string
  projectKey: string
  projectName: string
  isArchived: boolean
  headline: string
}
