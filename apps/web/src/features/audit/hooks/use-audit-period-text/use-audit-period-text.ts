import { useTranslation } from 'react-i18next'
import { formatCalendarDate } from '@shared/utils/format-calendar-date'
import type { AuditSearchDays } from '../../types'

export function useAuditPeriodText(days: AuditSearchDays) {
  const { t, i18n } = useTranslation()

  const { from, to } = days

  const formatDay = (day: string) => formatCalendarDate(day, i18n.language)

  if (from && to) {
    return t('common.dateRange', { start: formatDay(from), end: formatDay(to) })
  }

  if (from) return t('audit.filters.periodFrom', { date: formatDay(from) })

  if (to) return t('audit.filters.periodTo', { date: formatDay(to) })
}
