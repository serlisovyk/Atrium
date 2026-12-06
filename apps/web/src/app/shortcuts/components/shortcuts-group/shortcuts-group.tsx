import { useTranslation } from 'react-i18next'
import type { ShortcutsGroupProps } from '../../types'
import { ShortcutKeys } from '../shortcut-keys'
import styles from './shortcuts-group.module.css'

export function ShortcutsGroup({ group, shortcuts }: ShortcutsGroupProps) {
  const { t } = useTranslation()

  const groupShortcuts = shortcuts.filter((shortcut) => shortcut.group === group)

  if (groupShortcuts.length === 0) return null

  return (
    <section className={styles.group}>
      <h3 className={styles.title}>{t(`shortcuts.groups.${group}`)}</h3>
      <dl className={styles.list}>
        {groupShortcuts.map(({ id, labelKey }) => (
          <div key={id} className={styles.row}>
            <dt>{t(labelKey)}</dt>
            <dd className={styles.keys}>
              <ShortcutKeys id={id} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
