import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import type { SidebarToggleProps } from '@app/types'
import styles from './sidebar-toggle.module.css'

export function SidebarToggle({
  sidebarId,
  isCollapsed,
  onToggle,
}: SidebarToggleProps) {
  const { t } = useTranslation()

  const Icon = isCollapsed ? PanelLeftOpen : PanelLeftClose

  const label = t(isCollapsed ? 'shell.sidebar.expand' : 'shell.sidebar.collapse')

  return (
    <div className={styles.toggle}>
      <Tooltip label={label} isDisabled={!isCollapsed}>
        <Button
          variant="ghost"
          className={styles.button}
          data-collapsed={isCollapsed}
          aria-label={label}
          aria-controls={sidebarId}
          aria-expanded={!isCollapsed}
          onClick={onToggle}
        >
          <Icon
            className={styles.icon}
            strokeWidth={ICON_STROKE_WIDTH}
            aria-hidden="true"
          />
          {!isCollapsed && label}
        </Button>
      </Tooltip>
    </div>
  )
}
