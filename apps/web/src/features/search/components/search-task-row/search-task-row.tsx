import { SquareCheckBig } from 'lucide-react'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SearchTaskRowProps } from '../../types'
import { isTitleFragment } from '../../utils'
import { SearchFragment } from '../search-fragment'
import { SearchRow } from '../search-row'

export function SearchTaskRow({ task }: SearchTaskRowProps) {
  const { key, title, status, project, isArchived, fragment } = task

  const fragmentNode = <SearchFragment pieces={fragment} />

  const isTitle = isTitleFragment(task)

  return (
    <SearchRow
      icon={<SquareCheckBig strokeWidth={ICON_STROKE_WIDTH} />}
      code={key}
      title={isTitle ? fragmentNode : title}
      meta={`${project.name} · ${status.name}`}
      snippet={!isTitle && fragmentNode}
      isArchived={isArchived}
    />
  )
}
