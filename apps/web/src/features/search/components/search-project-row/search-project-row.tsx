import { Folder } from 'lucide-react'
import { Highlight, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SearchProjectRowProps } from '../../types'
import { SearchRow } from '../search-row'

export function SearchProjectRow({ project, searchTerm }: SearchProjectRowProps) {
  const { key, name, isArchived } = project

  return (
    <SearchRow
      icon={<Folder strokeWidth={ICON_STROKE_WIDTH} />}
      code={key}
      title={<Highlight text={name} query={searchTerm} />}
      isArchived={isArchived}
    />
  )
}
