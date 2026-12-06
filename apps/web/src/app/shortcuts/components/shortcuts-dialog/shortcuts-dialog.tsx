import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { SHORTCUT_GROUPS } from '../../constants'
import {
  useAvailableShortcuts,
  useCloseShortcuts,
  useIsShortcutsDialogOpen,
} from '../../hooks'
import { ShortcutsGroup } from '../shortcuts-group'
import styles from './shortcuts-dialog.module.css'

export function ShortcutsDialog() {
  const { t } = useTranslation()

  const shortcuts = useAvailableShortcuts()
  const isOpen = useIsShortcutsDialogOpen()
  const closeShortcuts = useCloseShortcuts()

  return (
    <Dialog
      title={t('shortcuts.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={closeShortcuts}
    >
      <div className={styles.groups}>
        {SHORTCUT_GROUPS.map((group) => (
          <ShortcutsGroup key={group} group={group} shortcuts={shortcuts} />
        ))}
      </div>
    </Dialog>
  )
}
