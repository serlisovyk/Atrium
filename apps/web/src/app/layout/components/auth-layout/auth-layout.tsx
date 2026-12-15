import { Outlet } from '@tanstack/react-router'
import { MAIN_CONTENT_ID } from '@app/constants'
import { AccessibilityButton, LanguageMenu, ThemeMenu } from '@features/preferences'
import { SkipLink } from '../skip-link'
import { ToastHost } from '../toast-host'
import styles from './auth-layout.module.css'

export function AuthLayout() {
  return (
    <div className={styles.layout}>
      <SkipLink />
      <div className={styles.actions}>
        <LanguageMenu />
        <ThemeMenu />
        <AccessibilityButton />
      </div>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className={styles.content}>
        <Outlet />
      </main>
      <ToastHost />
    </div>
  )
}
