import { TriangleAlert } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, VisuallyHidden } from '@atrium/ui'
import { formatEstimate, useEstimateUnits } from '@features/tasks'
import type { TimeReportDifferenceProps } from '../../types'
import { TimeReportNoEstimate } from '../time-report-no-estimate'
import styles from './time-report-difference.module.css'

export function TimeReportDifference({ difference }: TimeReportDifferenceProps) {
  const { t } = useTranslation()

  const units = useEstimateUnits()

  if (difference === null) return <TimeReportNoEstimate />

  const amount = formatEstimate(Math.abs(difference), units)

  if (difference > 0) {
    return (
      <span className={styles.over}>
        <TriangleAlert
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        +{amount}
        <VisuallyHidden>{t('timeReport.tasks.overrun')}</VisuallyHidden>
      </span>
    )
  }

  if (difference < 0) return <>−{amount}</>

  return <>{amount}</>
}
