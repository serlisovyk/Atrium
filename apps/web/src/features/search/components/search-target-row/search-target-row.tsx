import { Building2, FolderKanban } from 'lucide-react'
import { Highlight, ICON_STROKE_WIDTH } from '@atrium/ui'
import { PictureIcon } from '@shared/components/picture-icon'
import type { SearchTargetRowProps } from '../../types'
import { SearchRow } from '../search-row'

export function SearchTargetRow({ target, searchTerm }: SearchTargetRowProps) {
  const { id, kind, code, name, iconUrl, isArchived } = target

  const Icon = kind === 'workspace' ? Building2 : FolderKanban

  return (
    <SearchRow
      icon={
        iconUrl ? (
          <PictureIcon id={id} name={name} src={iconUrl} />
        ) : (
          <Icon strokeWidth={ICON_STROKE_WIDTH} />
        )
      }
      code={code}
      title={<Highlight text={name} query={searchTerm} />}
      isArchived={isArchived}
    />
  )
}
