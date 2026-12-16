import { Clock } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SearchRecentRowProps } from '../../types'
import { SearchRow } from '../search-row'

export function SearchRecentRow({ task }: SearchRecentRowProps) {
  const { projectKey, number, title } = task

  return (
    <SearchRow
      icon={<Clock strokeWidth={ICON_STROKE_WIDTH} />}
      code={`${projectKey}-${number}`}
      title={title}
    />
  )
}
