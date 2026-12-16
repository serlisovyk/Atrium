import { Check, Circle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, VisuallyHidden } from '@atrium/ui'
import type { FirstStepItemProps } from '../../types'
import styles from './first-step-item.module.css'

export function FirstStepItem({ isDone, children }: FirstStepItemProps) {
  const { t } = useTranslation()

  const Icon = isDone ? Check : Circle

  return (
    <li className={styles.item}>
      <Icon
        className={styles.icon}
        data-done={isDone}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      {children}
      {isDone && <VisuallyHidden>{t('onboarding.done')}</VisuallyHidden>}
    </li>
  )
}
