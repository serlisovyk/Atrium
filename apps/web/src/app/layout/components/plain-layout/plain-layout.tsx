import { Outlet } from '@tanstack/react-router'
import { ShortcutsHost } from '@features/shortcuts'
import { ContentColumn } from '../content-column'
import { Header } from '../header'
import { useIsDesktop, useToggleSidebar } from '../../hooks'
import styles from './plain-layout.module.css'

export function PlainLayout() {
  const isDesktop = useIsDesktop()
  const toggleSidebar = useToggleSidebar()

  return (
    <div className={styles.layout}>
      <Header />
      <main className={styles.main}>
        <ContentColumn>
          <Outlet />
        </ContentColumn>
      </main>
      <ShortcutsHost isEnabled={isDesktop} onToggleSidebar={toggleSidebar} />
    </div>
  )
}
