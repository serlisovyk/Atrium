import { Outlet } from '@tanstack/react-router'
import { Header } from '../header'
import { Sidebar } from '../sidebar'
import { useShell } from './hooks'
import styles from './shell.module.css'

export function Shell() {
  const {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  } = useShell()

  return (
    <div className={styles.shell}>
      <Header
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
