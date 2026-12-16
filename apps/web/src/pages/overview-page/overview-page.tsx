import { useTranslation } from 'react-i18next'
import { RecentEvents } from '@features/audit'
import { InviteButton, InvitesOverview } from '@features/invites'
import { MembersOverview } from '@features/members'
import { FirstSteps } from '@features/onboarding'
import { MANAGER_ROLES, useWorkspace, WorkspaceSummary } from '@features/workspaces'
import styles from './overview-page.module.css'

export function OverviewPage() {
  const { t } = useTranslation()

  const { role } = useWorkspace()

  const isManager = MANAGER_ROLES.includes(role)

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>{t('overview.title')}</h1>
      <WorkspaceSummary />
      <FirstSteps />
      <div className={styles.blocks}>
        <MembersOverview actions={<InviteButton />} />
        {isManager && (
          <div className={styles.aside}>
            <RecentEvents />
            <InvitesOverview />
          </div>
        )}
      </div>
    </div>
  )
}
