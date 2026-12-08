import { SHORTCUT_GROUPS } from '../../constants'
import { useListedShortcuts } from '../../hooks'
import { ShortcutsGroup } from '../shortcuts-group'
import styles from './shortcuts-list.module.css'

export function ShortcutsList() {
  const items = useListedShortcuts()

  return (
    <div className={styles.groups}>
      {SHORTCUT_GROUPS.map((group) => (
        <ShortcutsGroup key={group} group={group} items={items} />
      ))}
    </div>
  )
}
