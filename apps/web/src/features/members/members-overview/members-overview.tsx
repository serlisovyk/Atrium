import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { MemberList } from '../member-list'
import styles from './members-overview.module.css'

export function MembersOverview() {
  const { t } = useTranslation()

  const headingId = useId()

  const { slug } = useWorkspace()

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('members.title')}
      </h2>
      <MemberList />
      <Link to={ROUTES.MEMBERS} params={{ slug }} className={styles.link}>
        {t('members.all')}
      </Link>
    </section>
  )
}
