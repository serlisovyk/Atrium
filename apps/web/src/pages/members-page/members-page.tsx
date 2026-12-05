import { useTranslation } from 'react-i18next'
import { InviteButton, InviteSection } from '@features/invites'
import { LeaveWorkspaceButton, MemberList } from '@features/members'
import styles from './members-page.module.css'

export function MembersPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>{t('members.title')}</h1>
        <InviteButton />
      </div>
      <MemberList hasActions />
      <InviteSection />
      <LeaveWorkspaceButton />
    </div>
  )
}
