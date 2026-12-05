import { Menu } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { HeaderProps } from '@app/types'
import { UserMenu } from '@features/auth'
import { LanguageMenu, ThemeMenu } from '@features/preferences'
import { WorkspaceSwitcher } from '@features/workspaces'
import { APP_NAME } from '@shared/constants'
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
      <p className={styles.brand}>
        <svg className={styles.mark} viewBox="0 0 30 30" aria-hidden="true">
          <circle className={styles.markCircle} cx="15" cy="15" r="15" />
          <path
            className={styles.markArch}
            d="M9 21v-6.5a6 6 0 0 1 12 0V21"
            fill="none"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle className={styles.markDot} cx="15" cy="17" r="1.8" />
        </svg>
        <span className={styles.name}>{APP_NAME}</span>
      </p>
      <WorkspaceSwitcher />
      <div className={styles.actions}>
        <LanguageMenu />
        <ThemeMenu />
        <UserMenu />
      </div>
    </header>
  )
}
