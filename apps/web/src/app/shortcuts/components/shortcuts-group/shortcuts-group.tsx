import { useTranslation } from 'react-i18next'
import type { ShortcutsGroupProps } from '../../types'
import { ShortcutKeys } from '../shortcut-keys'
import styles from './shortcuts-group.module.css'

export function ShortcutsGroup({ group, items }: ShortcutsGroupProps) {
  const { t } = useTranslation()

  const groupItems = items.filter(({ shortcut }) => shortcut.group === group)

  if (groupItems.length === 0) return null

  return (
    <section className={styles.group}>
      <h3 className={styles.title}>{t(`shortcuts.groups.${group}`)}</h3>
      <dl className={styles.list}>
        {groupItems.map(({ shortcut: { id, labelKey }, isMuted }) => (
          <div key={id} className={styles.row} data-muted={isMuted}>
            <dt>{t(labelKey)}</dt>
            <dd className={styles.keys}>
              {isMuted && (
                <span className={styles.note}>{t('shortcuts.workspaceOnly')}</span>
              )}
              <ShortcutKeys id={id} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
