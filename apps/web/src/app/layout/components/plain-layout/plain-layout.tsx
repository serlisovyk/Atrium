import { Outlet } from '@tanstack/react-router'
import { ShortcutsHost } from '@app/shortcuts'
import { Header } from '../header'
import styles from './plain-layout.module.css'

export function PlainLayout() {
  return (
    <div className={styles.layout}>
      <Header />
      <main className={styles.main}>
        <Outlet />
      </main>
      <ShortcutsHost />
    </div>
  )
}
