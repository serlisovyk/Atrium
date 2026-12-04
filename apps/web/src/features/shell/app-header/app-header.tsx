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
          aria-controls={sidebarId}
          aria-expanded={isSidebarOpen}
          popoverTarget={sidebarId}
          onClick={handleMenuClick}
        >
          {t('shell.menu')}
        </Button>
      </div>
      <p className={styles.brand}>{APP_NAME}</p>
      <div className={styles.actions}>
        <LanguageMenu />
        <ThemeMenu />
      </div>
    </header>
  )
}
