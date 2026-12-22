import { Menu } from 'lucide-react'
import type { MouseEvent, PropsWithChildren } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { HeaderProps } from '@app/types'
import { Logo } from '@shared/components/logo'
import { useHeaderFit } from '../../hooks'
import styles from './header-frame.module.css'

export function HeaderFrame(props: PropsWithChildren<HeaderProps>) {
  const { hasSidebar, sidebarId, isSidebarOpen, onMenuClick, children } = props

  const { t } = useTranslation()

  const headerRef = useHeaderFit()

  const handleMenuClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    onMenuClick?.()
  }

  return (
    <header ref={headerRef} className={styles.header}>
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
      <div className={styles.logo}>
        <Logo />
      </div>
      {children}
    </header>
  )
}
