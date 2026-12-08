import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { useCloseShortcuts, useIsShortcutsDialogOpen } from '../../hooks'
import { ShortcutsList } from '../shortcuts-list'

export function ShortcutsDialog() {
  const { t } = useTranslation()

  const isOpen = useIsShortcutsDialogOpen()
  const closeShortcuts = useCloseShortcuts()

  return (
    <Dialog
      title={t('shortcuts.title')}
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={closeShortcuts}
    >
      <ShortcutsList />
    </Dialog>
  )
}
