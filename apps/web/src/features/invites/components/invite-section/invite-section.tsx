import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useInviteRoles } from '../../hooks'
import { InviteList } from '../invite-list'
import styles from './invite-section.module.css'

export function InviteSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const roles = useInviteRoles()

  if (roles.length === 0) return

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('invites.title')}
      </h2>
      <InviteList />
    </section>
  )
}
