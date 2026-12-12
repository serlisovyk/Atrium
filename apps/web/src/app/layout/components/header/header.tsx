import { Menu } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { HeaderProps } from '@app/types'
import { UserLink } from '@features/auth'
import { LanguageMenu, ThemeMenu } from '@features/preferences'
import { TimerChip } from '@features/tasks'
import { WorkspaceSwitcher } from '@features/workspaces'
import { ConnectionStatus } from '@shared/components/connection-status'
import { Logo } from '@shared/components/logo'
import styles from './header.module.css'

export function Header(props: HeaderProps) {
  const { hasSidebar, sidebarId, isSidebarOpen, onMenuClick } = props

  const { t } = useTranslation()

  const handleMenuClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    onMenuClick?.()
  }

  return (
    <header className={styles.header}>
      {hasSidebar && (
        <div className={styles.menu}>
          <Button
            variant="ghost"
            aria-label={t('shell.menu')}
            aria-controls={sidebarId}
            aria-expanded={isSidebarOpen}
            popoverTarget={sidebarId}
            onClick={handleMenuClick}
          >
            <Menu
              className={styles.menuIcon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          </Button>
        </div>
      )}
      <Logo />
      <WorkspaceSwitcher />
      <div className={styles.actions}>
        <TimerChip />
        <ConnectionStatus />
        <LanguageMenu />
        <ThemeMenu />
        <UserLink />
      </div>
    </header>
  )
}
