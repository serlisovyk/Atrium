import { useTranslation } from 'react-i18next'
import { VisuallyHidden } from '@atrium/ui'

export function TimeReportNoEstimate() {
  const { t } = useTranslation()

  return (
    <>
      <span aria-hidden="true">—</span>
      <VisuallyHidden>{t('timeReport.tasks.noEstimate')}</VisuallyHidden>
    </>
  )
}
