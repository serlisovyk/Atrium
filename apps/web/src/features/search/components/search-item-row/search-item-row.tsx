import type { SearchItemRowProps } from '../../types'
import { SearchProjectRow } from '../search-project-row'
import { SearchRecentRow } from '../search-recent-row'
import { SearchTaskRow } from '../search-task-row'

export function SearchItemRow({ item, searchTerm }: SearchItemRowProps) {
  switch (item.kind) {
    case 'task':
      return <SearchTaskRow task={item.task} />
    case 'project':
      return <SearchProjectRow project={item.project} searchTerm={searchTerm} />
    case 'recent':
      return <SearchRecentRow task={item.task} />
    default:
      return null
  }
}
