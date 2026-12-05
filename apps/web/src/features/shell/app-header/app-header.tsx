import { Menu } from 'lucide-react'
import type { MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { LanguageMenu, ThemeMenu } from '@features/preferences'
import { APP_NAME } from '@features/shell/constants'
import styles from './app-header.module.css'

interface AppHeaderProps {
  sidebarId: string
  isSidebarOpen: boolean
  onMenuClick: () => void
}

export function AppHeader({
  sidebarId,
  isSidebarOpen,
  onMenuClick,
}: AppHeaderProps) {
  const { t } = useTranslation()

  const handleMenuClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    onMenuClick()
  }

  return (
    <header className={styles.header}>
      <div className={styles.menu}>
        <Button
          variant="ghost"
          aria-label={t('shell.menu')}
          aria-controls={sidebarId}
          aria-expanded={isSidebarOpen}
          popoverTarget={sidebarId}
          onClick={handleMenuClick}
        >
          <Menu className={styles.menuIcon} strokeWidth={1.75} aria-hidden="true" />
        </Button>
      </div>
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
      <div className={styles.actions}>
        <LanguageMenu />
        <ThemeMenu />
      </div>
    </header>
  )
}
