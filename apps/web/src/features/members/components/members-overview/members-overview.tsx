import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Card } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import { MEMBERS_OVERVIEW_LIMIT } from '../../constants'
import { useMembersQuery } from '../../queries'
import { MemberList } from '../member-list'
import type { MembersOverviewProps } from '../../types'

export function MembersOverview({ actions }: MembersOverviewProps) {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { members } = useMembersQuery(slug)

  return (
    <Card
      title={t('members.title')}
      footer={
        <>
          <Link to={ROUTES.MEMBERS} params={{ slug }}>
            {t('members.all')}
          </Link>
          {actions}
        </>
      }
    >
      {members && <p>{t('members.total', { count: members.length })}</p>}
      <MemberList limit={MEMBERS_OVERVIEW_LIMIT} />
    </Card>
  )
}
