import type { MenuTriggerProps } from '../types'
import styles from './menu-trigger.module.css'

export function MenuTrigger({ icon: Icon, label }: MenuTriggerProps) {
  return (
    <>
      <Icon className={styles.icon} strokeWidth={1.75} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </>
  )
}
