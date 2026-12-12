import { useTranslation } from 'react-i18next'
import { DEFAULT_STATUSES } from '@atrium/shared'
import { getCurrentLanguage } from '@shared/i18n'

export function DefaultStatusesHint() {
  const { t, i18n } = useTranslation()

  const statuses = DEFAULT_STATUSES[getCurrentLanguage(i18n.language)]
    .map(({ name }) => name)
    .join(', ')

  return t('projects.statusesHint.default', { statuses })
}
