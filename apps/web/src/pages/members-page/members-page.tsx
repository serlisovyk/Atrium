import { useTranslation } from 'react-i18next'
import { HelpTopicLink } from '@shared/components/help-topic-link'
import { HELP_SECTION_ID } from '@shared/constants'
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
      <HelpTopicLink section={HELP_SECTION_ID.WORKSPACES}>
        {t('help.topics.roles')}
      </HelpTopicLink>
      <MemberList hasActions />
      <InviteSection />
      <LeaveWorkspaceButton />
    </div>
  )
}
