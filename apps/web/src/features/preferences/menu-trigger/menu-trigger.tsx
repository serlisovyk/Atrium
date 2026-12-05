import { ICON_STROKE_WIDTH } from '@shared/constants'
import type { MenuTriggerProps } from '../types'
import styles from './menu-trigger.module.css'

export function MenuTrigger({ icon: Icon, label }: MenuTriggerProps) {
  return (
    <>
      <Icon
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.label}>{label}</span>
    </>
  )
}
