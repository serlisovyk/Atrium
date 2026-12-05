import { useTranslation } from 'react-i18next'
import { InviteButton } from '@features/invites'
import { MembersOverview } from '@features/members'
import { WorkspaceSummary } from '@features/workspaces'
import styles from './overview-page.module.css'

export function OverviewPage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('overview.title')}</h1>
      <WorkspaceSummary />
      <MembersOverview actions={<InviteButton />} />
    </div>
  )
}
