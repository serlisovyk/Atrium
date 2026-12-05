import type { LucideIcon } from 'lucide-react'
import styles from './menu-trigger.module.css'

interface MenuTriggerProps {
  icon: LucideIcon
  label: string
}

export function MenuTrigger({ icon: Icon, label }: MenuTriggerProps) {
  return (
    <>
      <Icon className={styles.icon} strokeWidth={1.75} aria-hidden="true" />
      <span className={styles.label}>{label}</span>
    </>
  )
}
