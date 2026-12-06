import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useMemberActions, useMembersQuery } from '../../queries'
import { MemberActions } from '../member-actions'
import { MemberItem } from '../member-item'
import type { MemberListProps } from '../../types'
import styles from './member-list.module.css'

export function MemberList({ hasActions = false, limit }: MemberListProps) {
  const { t } = useTranslation()

  const { slug, role } = useWorkspace()

  const { members, isPending, isError, refetch } = useMembersQuery(slug)

  const { isFailed, changeRole, removeMember } = useMemberActions(slug)

  const shownMembers = members?.slice(0, limit)

  return (
    <>
      {isFailed && <p role="alert">{t('members.actionError')}</p>}
      {isPending && <Spinner label={t('members.loading')} />}
      {members?.length === 0 && <p>{t('members.empty')}</p>}
      {shownMembers && shownMembers.length > 0 && (
        <ul className={styles.list}>
          {shownMembers.map((member) => (
            <MemberItem key={member.userId} member={member}>
              {hasActions && (
                <MemberActions
                  member={member}
                  actorRole={role}
                  onChangeRole={changeRole}
                  onRemove={removeMember}
                />
              )}
            </MemberItem>
          ))}
        </ul>
      )}
      {isError && !members && (
        <LoadError
          message={t('members.loadError')}
          retryLabel={t('common.retry')}
          onRetry={() => void refetch()}
        />
      )}
    </>
  )
}
