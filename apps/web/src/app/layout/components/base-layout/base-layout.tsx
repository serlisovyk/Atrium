import { Outlet } from '@tanstack/react-router'
import type { BaseLayoutProps } from '@app/types'
import { MAIN_CONTENT_ID } from '@app/constants'
import { SearchPalette, useOpenSearch } from '@features/search'
import { ShortcutsHost } from '@features/shortcuts'
import { ContentColumn } from '../content-column'
import { Header } from '../header'
import { SkipLink } from '../skip-link'
import { ToastHost } from '../toast-host'
import {
  useIsDesktop,
  useIsSidebarCollapsed,
  useSidebar,
  useToggleSidebar,
} from '../../hooks'
import styles from './base-layout.module.css'

export function BaseLayout({ renderHeader, renderSidebar }: BaseLayoutProps) {
  const {
    sidebarId,
    sidebarRef,
    isSidebarOpen,
    handleMenuClick,
    handleSidebarToggle,
  } = useSidebar()

  const isDesktop = useIsDesktop()
  const toggleSidebar = useToggleSidebar()
  const openSearch = useOpenSearch()
  const isSidebarCollapsed = useIsSidebarCollapsed()

  const hasSidebar = renderSidebar !== undefined

  const headerProps = {
    hasSidebar,
    sidebarId,
    isSidebarOpen,
    onMenuClick: handleMenuClick,
  }

  return (
    <div
      className={styles.layout}
      data-has-sidebar={hasSidebar}
      data-sidebar-collapsed={isSidebarCollapsed}
    >
      <SkipLink />
      {renderHeader ? renderHeader(headerProps) : <Header {...headerProps} />}
      {renderSidebar?.({
        id: sidebarId,
        ref: sidebarRef,
        onToggle: handleSidebarToggle,
      })}
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className={styles.main}>
        <ContentColumn>
          <Outlet />
        </ContentColumn>
      </main>
      <ShortcutsHost
        isEnabled={isDesktop}
        onToggleSidebar={toggleSidebar}
        onOpenSearch={openSearch}
      />
      <SearchPalette />
      <ToastHost />
    </div>
  )
}
