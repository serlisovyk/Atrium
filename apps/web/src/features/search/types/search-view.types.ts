import type { SearchResponse } from '@atrium/shared'
import type { RecentTask } from '@shared/recent-tasks'
import type { SearchGroup } from './search-group.types'

export type SearchViewState =
  'start' | 'short' | 'loading' | 'error' | 'empty' | 'list'

export interface SearchView {
  state: SearchViewState
  groups: readonly SearchGroup[]
}

export interface SearchViewInput {
  slug: string
  searchTerm: string
  response: SearchResponse | undefined
  isError: boolean
  recentTasks: readonly RecentTask[]
}
