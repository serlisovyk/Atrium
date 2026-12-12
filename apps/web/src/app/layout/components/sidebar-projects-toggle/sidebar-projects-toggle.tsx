import { ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { SidebarProjectsToggleProps } from '@app/types'
import styles from './sidebar-projects-toggle.module.css'

export function SidebarProjectsToggle({
  isFolded,
  onToggle,
}: SidebarProjectsToggleProps) {
  const { t } = useTranslation()

  return (
    <Button
      variant="ghost"
      className={styles.button}
      aria-label={t(isFolded ? 'shell.projects.expand' : 'shell.projects.collapse')}
      aria-expanded={!isFolded}
      onClick={onToggle}
    >
      <ChevronDown
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
    </Button>
  )
}
