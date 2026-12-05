import { useTranslation } from 'react-i18next'
import { LeaveWorkspaceButton, MemberList } from '@features/members'
import styles from './members-page.module.css'

export function MembersPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('members.title')}</h1>
      <MemberList hasActions />
      <LeaveWorkspaceButton />
    </div>
  )
}
