import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Button, Spinner } from '@atrium/ui'
import { useAccountQuery } from '../../queries'
import { ProfileForm } from '../profile-form'
import styles from './profile-section.module.css'

export function ProfileSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { user, isPending, isError, refetch } = useAccountQuery()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('account.profile.title')}
      </h2>
      {isPending && <Spinner label={t('account.loading')} />}
      {user && (
        <>
          <div className={styles.identity}>
            <Avatar id={user.id} name={user.name} />
            <p className={styles.email}>{user.email}</p>
          </div>
          <ProfileForm name={user.name} />
        </>
      )}
      {isError && !user && (
        <div className={styles.error}>
          <p role="alert">{t('account.loadError')}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            {t('account.retry')}
          </Button>
        </div>
      )}
    </section>
  )
}
