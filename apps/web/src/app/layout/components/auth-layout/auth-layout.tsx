import { Outlet } from '@tanstack/react-router'
import { LanguageMenu, ThemeMenu } from '@features/preferences'
import { ToastHost } from '../toast-host'
import styles from './auth-layout.module.css'

export function AuthLayout() {
  return (
    <main className={styles.layout}>
      <div className={styles.actions}>
        <LanguageMenu />
        <ThemeMenu />
      </div>
      <div className={styles.content}>
        <Outlet />
      </div>
      <ToastHost />
    </main>
  )
}
