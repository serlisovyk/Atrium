import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { useAccountQuery } from '../../queries'
import { AvatarSettings } from '../avatar-settings'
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
          <AvatarSettings user={user} />
          <ProfileForm name={user.name} />
        </>
      )}
      {isError && !user && (
        <LoadError
          message={t('account.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
    </section>
  )
}
