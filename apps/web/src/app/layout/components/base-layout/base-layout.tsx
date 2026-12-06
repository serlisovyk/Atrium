import { Outlet } from '@tanstack/react-router'
import { Header } from '../header'
import { Sidebar } from '../sidebar'
import { ToastHost } from '../toast-host'
import { useOpenWorkspace, useSidebar } from '../../hooks'
import styles from './base-layout.module.css'

export function BaseLayout() {
  const {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  } = useSidebar()

  const workspace = useOpenWorkspace()

  const hasSidebar = workspace !== undefined

  return (
    <div className={styles.layout} data-has-sidebar={hasSidebar}>
      <Header
        hasSidebar={hasSidebar}
        sidebarId={sidebarId}
        isSidebarOpen={isSidebarOpen}
        onMenuClick={handleMenuClick}
      />
      {hasSidebar && (
        <Sidebar
          id={sidebarId}
          slug={workspace.slug}
          role={workspace.role}
          ref={sidebarRef}
          onToggle={handleSidebarToggle}
        />
      )}
      <main className={styles.main}>
        <Outlet />
      </main>
      <ToastHost />
    </div>
  )
}
