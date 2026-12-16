import type { ParseKeys } from 'i18next'
import type { SearchComment, SearchProject, SearchTask } from '@atrium/shared'
import type { RecentTask } from '@shared/recent-tasks'

export interface SearchTaskItem {
  kind: 'task'
  id: string
  task: SearchTask
}

export interface SearchProjectItem {
  kind: 'project'
  id: string
  project: SearchProject
}

export interface SearchCommentItem {
  kind: 'comment'
  id: string
  comment: SearchComment
}

export interface SearchRecentItem {
  kind: 'recent'
  id: string
  task: RecentTask
}

export type SearchItem =
  SearchTaskItem | SearchProjectItem | SearchCommentItem | SearchRecentItem

export type SearchGroupId = 'recent' | 'tasks' | 'projects' | 'comments'

export type SearchGroupLabelKey = Extract<ParseKeys, `search.groups.${string}`>

export interface SearchGroup {
  id: SearchGroupId
  labelKey: SearchGroupLabelKey
  items: readonly SearchItem[]
}
