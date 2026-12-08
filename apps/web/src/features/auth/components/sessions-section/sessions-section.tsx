import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useLogout } from '../../hooks'
import { LogoutAllDialog } from '../logout-all-dialog'
import styles from './sessions-section.module.css'

export function SessionsSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { logout, isPending } = useLogout()

  const [isDialogOpen, setIsDialogOpen] = useState(false)

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('auth.sessions.title')}
      </h2>
      <p className={styles.hint}>{t('auth.sessions.hint')}</p>
      <div className={styles.actions}>
        <Button variant="secondary" disabled={isPending} onClick={logout}>
          {t('auth.logout')}
        </Button>
        <Button variant="secondary" onClick={() => setIsDialogOpen(true)}>
          {t('auth.sessions.logoutAll')}
        </Button>
      </div>
      <LogoutAllDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
    </section>
  )
}
