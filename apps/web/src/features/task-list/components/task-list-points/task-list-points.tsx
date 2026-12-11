import { Gauge } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, VisuallyHidden } from '@atrium/ui'
import type { TaskListPointsProps } from '../../types'
import styles from './task-list-points.module.css'

export function TaskListPoints({ points }: TaskListPointsProps) {
  const { t } = useTranslation()

  if (points === null) return null

  return (
    <span className={styles.points}>
      <Gauge
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <VisuallyHidden>{t('taskList.points')}</VisuallyHidden>
      {points}
    </span>
  )
}
