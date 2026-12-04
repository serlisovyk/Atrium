import { Outlet } from '@tanstack/react-router'
import { AppHeader } from '@features/shell/app-header'
import { Sidebar } from '@features/shell/sidebar'
import styles from './app-shell.module.css'
import { useAppShell } from './use-app-shell'

export function AppShell() {
  const {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  } = useAppShell()

  return (
    <div className={styles.shell}>
      <AppHeader
        sidebarId={sidebarId}
        isSidebarOpen={isSidebarOpen}
        onMenuClick={handleMenuClick}
      />
      <Sidebar id={sidebarId} ref={sidebarRef} onToggle={handleSidebarToggle} />
      <main className={styles.main}>
        <Outlet />
      </main>
    </div>
  )
}
