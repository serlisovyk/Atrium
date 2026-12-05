import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { PasswordForm } from '../password-form'
import styles from './password-section.module.css'

export function PasswordSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const [changeCount, setChangeCount] = useState(0)

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('account.password.title')}
      </h2>
      <PasswordForm
        key={changeCount}
        onChanged={() => setChangeCount((count) => count + 1)}
      />
      {changeCount > 0 && (
        <p role="status" className={styles.done}>
          {t('account.password.changed')}
        </p>
      )}
    </section>
  )
}
