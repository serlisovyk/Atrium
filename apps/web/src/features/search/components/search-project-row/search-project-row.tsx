import { Folder } from 'lucide-react'
import { Highlight, ICON_STROKE_WIDTH } from '@atrium/ui'
import { PictureIcon } from '@shared/components/picture-icon'
import type { SearchProjectRowProps } from '../../types'
import { SearchRow } from '../search-row'

export function SearchProjectRow({ project, searchTerm }: SearchProjectRowProps) {
  const { id, key, name, iconUrl, isArchived } = project

  return (
    <SearchRow
      icon={
        iconUrl ? (
          <PictureIcon id={id} name={name} src={iconUrl} />
        ) : (
          <Folder strokeWidth={ICON_STROKE_WIDTH} />
        )
      }
      code={key}
      title={<Highlight text={name} query={searchTerm} />}
      isArchived={isArchived}
    />
  )
}
