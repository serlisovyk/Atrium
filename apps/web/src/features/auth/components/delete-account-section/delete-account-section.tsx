import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useServerAdminQuery } from '../../queries'
import { DeleteAccountDialog } from '../delete-account-dialog'
import styles from './delete-account-section.module.css'

export function DeleteAccountSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { isServerAdmin, isPending } = useServerAdminQuery()

  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const canDelete = !isPending && !isServerAdmin

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('auth.deleteAccount.title')}
      </h2>
      <p>{t('auth.deleteAccount.removed')}</p>
      <p>{t('auth.deleteAccount.kept')}</p>
      {isServerAdmin && (
        <p className={styles.hint}>{t('auth.deleteAccount.serverAdmin')}</p>
      )}
      {canDelete && (
        <Button variant="danger" onClick={() => setIsDialogOpen(true)}>
          {t('auth.deleteAccount.open')}
        </Button>
      )}
      <DeleteAccountDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
    </section>
  )
}
