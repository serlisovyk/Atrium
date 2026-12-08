import { Outlet } from '@tanstack/react-router'
import type { BaseLayoutProps } from '@app/types'
import { ShortcutsHost } from '@features/shortcuts'
import { ContentColumn } from '../content-column'
import { Header } from '../header'
import { ToastHost } from '../toast-host'
import {
  useIsDesktop,
  useIsSidebarCollapsed,
  useSidebar,
  useToggleSidebar,
} from '../../hooks'
import styles from './base-layout.module.css'

export function BaseLayout({ renderSidebar }: BaseLayoutProps) {
  const {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  } = useSidebar()

  const isDesktop = useIsDesktop()
  const toggleSidebar = useToggleSidebar()
  const isSidebarCollapsed = useIsSidebarCollapsed()

  const hasSidebar = renderSidebar !== undefined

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
      {renderSidebar?.({
        id: sidebarId,
        ref: sidebarRef,
        onToggle: handleSidebarToggle,
      })}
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
