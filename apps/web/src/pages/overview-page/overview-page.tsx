import { LayoutGrid } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@atrium/ui'
import { ICON_STROKE_WIDTH } from '@shared/constants'
import { EMPTY_STATE_ICON_SIZE } from './constants'
import styles from './overview-page.module.css'

export function OverviewPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('overview.title')}</h1>
      <EmptyState
        title={t('overview.empty')}
        icon={
          <LayoutGrid size={EMPTY_STATE_ICON_SIZE} strokeWidth={ICON_STROKE_WIDTH} />
        }
      />
    </div>
  )
}
