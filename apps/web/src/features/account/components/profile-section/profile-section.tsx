import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Button, Spinner } from '@atrium/ui'
import { useAccount } from '../../hooks'
import { ProfileForm } from '../profile-form'
import styles from './profile-section.module.css'

export function ProfileSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { data, isPending, isError, refetch } = useAccount()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('account.profile.title')}
      </h2>
      {isPending && <Spinner label={t('account.loading')} />}
      {data && (
        <>
          <div className={styles.identity}>
            <Avatar id={data.user.id} name={data.user.name} />
            <p className={styles.email}>{data.user.email}</p>
          </div>
          <ProfileForm name={data.user.name} />
        </>
      )}
      {isError && !data && (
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
