import type { SearchItemRowProps } from '../../types'
import { SearchCommandRow } from '../search-command-row'
import { SearchCommentRow } from '../search-comment-row'
import { SearchProjectRow } from '../search-project-row'
import { SearchRecentRow } from '../search-recent-row'
import { SearchTargetRow } from '../search-target-row'
import { SearchTaskRow } from '../search-task-row'

export function SearchItemRow({ item, searchTerm }: SearchItemRowProps) {
  switch (item.kind) {
    case 'task':
      return <SearchTaskRow task={item.task} />
    case 'project':
      return <SearchProjectRow project={item.project} searchTerm={searchTerm} />
    case 'comment':
      return <SearchCommentRow comment={item.comment} />
    case 'recent':
      return <SearchRecentRow task={item.task} />
    case 'command':
      return <SearchCommandRow command={item.command} />
    case 'target':
      return <SearchTargetRow target={item.target} searchTerm={searchTerm} />
    default:
      return null
  }
}
