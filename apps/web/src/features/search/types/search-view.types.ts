import type { SearchResponse } from '@atrium/shared'
import type { Command } from '@features/commands'
import type { RecentTask } from '@shared/recent-tasks'
import type { SearchGroup } from './search-group.types'

export type SearchViewState =
  'short' | 'loading' | 'error' | 'empty' | 'none' | 'list'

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
  commands: readonly Command[]
  isCommandsOnly: boolean
}
