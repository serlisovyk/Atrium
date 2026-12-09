import { useTranslation } from 'react-i18next'
import { formatDateTime } from '@shared/utils/format-date-time'
import type { TaskFeedTimeProps } from '../../types'
import { formatRelativeTime } from '../../utils'

export function TaskFeedTime({ isoDate }: TaskFeedTimeProps) {
  const { i18n } = useTranslation()

  return (
    <time dateTime={isoDate} title={formatDateTime(isoDate, i18n.language)}>
      {formatRelativeTime(isoDate, i18n.language)}
    </time>
  )
}
