import { Building2, FolderKanban } from 'lucide-react'
import { Highlight, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SearchTargetRowProps } from '../../types'
import { SearchRow } from '../search-row'

export function SearchTargetRow({ target, searchTerm }: SearchTargetRowProps) {
  const { kind, code, name, isArchived } = target

  const Icon = kind === 'workspace' ? Building2 : FolderKanban

  return (
    <SearchRow
      icon={<Icon strokeWidth={ICON_STROKE_WIDTH} />}
      code={code}
      title={<Highlight text={name} query={searchTerm} />}
      isArchived={isArchived}
    />
  )
}
