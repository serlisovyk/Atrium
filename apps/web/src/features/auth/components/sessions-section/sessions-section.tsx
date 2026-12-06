import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { LogoutAllDialog } from '../logout-all-dialog'
import styles from './sessions-section.module.css'

export function SessionsSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const [isDialogOpen, setIsDialogOpen] = useState(false)

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('auth.sessions.title')}
      </h2>
      <p className={styles.hint}>{t('auth.sessions.hint')}</p>
      <Button variant="secondary" onClick={() => setIsDialogOpen(true)}>
        {t('auth.sessions.logoutAll')}
      </Button>
      <LogoutAllDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
      />
    </section>
  )
}
