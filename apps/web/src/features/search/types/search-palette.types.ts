import type { ReactNode } from 'react'
import type { SearchComment, SearchProject, SearchTask } from '@atrium/shared'
import type { RecentTask } from '@shared/recent-tasks'
import type { SearchGroup, SearchItem } from './search-group.types'
import type { SearchViewState } from './search-view.types'

export interface SearchPaletteContentProps {
  slug: string
  onClose: () => void
}

export interface SearchStateProps {
  state: SearchViewState
  searchTerm: string
  onRetry: () => void
}

export interface SearchResultGroupProps {
  group: SearchGroup
  activeId: string | undefined
  searchTerm: string
  onActivate: (id: string) => void
  onSelect: (item: SearchItem) => void
}

export interface SearchOptionProps {
  item: SearchItem
  isActive: boolean
  searchTerm: string
  onActivate: (id: string) => void
  onSelect: (item: SearchItem) => void
}

export interface SearchItemRowProps {
  item: SearchItem
  searchTerm: string
}

export interface SearchRowProps {
  icon: ReactNode
  code?: string
  title: ReactNode
  meta?: string
  hotkey?: ReactNode
  snippet?: ReactNode
  isArchived?: boolean
}

export interface SearchTaskRowProps {
  task: SearchTask
}

export interface SearchProjectRowProps {
  project: SearchProject
  searchTerm: string
}

export interface SearchCommentRowProps {
  comment: SearchComment
}

export interface SearchRecentRowProps {
  task: RecentTask
}
