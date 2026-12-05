import { Outlet } from '@tanstack/react-router'
import { Header } from '../header'
import { Sidebar } from '../sidebar'
import { useSidebar } from '../hooks'
import styles from './base-layout.module.css'

export function BaseLayout() {
  const {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  } = useSidebar()

  return (
    <div className={styles.layout}>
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
