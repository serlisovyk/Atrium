import { Link } from '@tanstack/react-router'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { MEMBERS_OVERVIEW_LIMIT } from '../../constants'
import { useMembersQuery } from '../../queries'
import { MemberList } from '../member-list'
import type { MembersOverviewProps } from '../../types'
import styles from './members-overview.module.css'

export function MembersOverview({ actions }: MembersOverviewProps) {
  const { t } = useTranslation()

  const headingId = useId()

  const { slug } = useWorkspace()

  const { members } = useMembersQuery(slug)

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('members.title')}
      </h2>
      {members && <p>{t('members.total', { count: members.length })}</p>}
      <MemberList limit={MEMBERS_OVERVIEW_LIMIT} />
      <div className={styles.footer}>
        <Link to={ROUTES.MEMBERS} params={{ slug }}>
          {t('members.all')}
        </Link>
        {actions}
      </div>
    </section>
  )
}
