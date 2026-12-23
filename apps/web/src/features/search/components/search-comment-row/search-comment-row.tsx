import { MessageSquare } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { getPersonName } from '@shared/utils/get-person-name'
import type { SearchCommentRowProps } from '../../types'
import { SearchFragment } from '../search-fragment'
import { SearchRow } from '../search-row'

export function SearchCommentRow({ comment }: SearchCommentRowProps) {
  const { author, task, isArchived, fragment } = comment

  const { t } = useTranslation()

  const authorName = getPersonName(author?.name, t)

  return (
    <SearchRow
      icon={<MessageSquare strokeWidth={ICON_STROKE_WIDTH} />}
      code={task.key}
      title={<SearchFragment pieces={fragment} />}
      meta={`${authorName} · ${task.title}`}
      isArchived={isArchived}
    />
  )
}
