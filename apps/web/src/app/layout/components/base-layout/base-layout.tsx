import { Outlet } from '@tanstack/react-router'
import { ShortcutsHost } from '@features/shortcuts'
import { useOpenWorkspace } from '@features/workspaces'
import { ContentColumn } from '../content-column'
import { Header } from '../header'
import { Sidebar } from '../sidebar'
import { ToastHost } from '../toast-host'
import {
  useIsDesktop,
  useIsSidebarCollapsed,
  useSidebar,
  useToggleSidebar,
} from '../../hooks'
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
  const isDesktop = useIsDesktop()
  const toggleSidebar = useToggleSidebar()
  const isSidebarCollapsed = useIsSidebarCollapsed()

  const hasSidebar = workspace !== undefined

  return (
    <div
      className={styles.layout}
      data-has-sidebar={hasSidebar}
      data-sidebar-collapsed={isSidebarCollapsed}
    >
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
        <ContentColumn>
          <Outlet />
        </ContentColumn>
      </main>
      <ShortcutsHost isEnabled={isDesktop} onToggleSidebar={toggleSidebar} />
      <ToastHost />
    </div>
  )
}
