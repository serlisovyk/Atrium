import { useTranslation } from 'react-i18next'
import { LoadError, SkeletonList } from '@atrium/ui'
import { SKELETON_LIST_ROWS, SKELETON_OVERVIEW_ROWS } from '@shared/constants'
import { useRowMotion } from '@shared/hooks'
import { useWorkspace } from '@features/workspaces'
import { useMemberActions, useMembersQuery } from '../../queries'
import { MemberActions } from '../member-actions'
import { MemberItem } from '../member-item'
import { MemberItemSkeleton } from '../member-item-skeleton'
import type { MemberListProps } from '../../types'
import styles from './member-list.module.css'

export function MemberList({ hasActions = false, limit }: MemberListProps) {
  const { t } = useTranslation()

  const { slug, role } = useWorkspace()

  const { members, isPending, isError, refetch } = useMembersQuery(slug)

  const { isFailed, changeRole, removeMember } = useMemberActions(slug)

  const hasMotion = limit === undefined
  const memberIds = hasMotion ? members?.map(({ userId }) => userId) : undefined

  const { getRowMotion } = useRowMotion({ ids: memberIds })

  const shownMembers = members?.slice(0, limit)
  const skeletonRows = hasMotion ? SKELETON_LIST_ROWS : SKELETON_OVERVIEW_ROWS

  return (
    <>
      {isFailed && <p role="alert">{t('members.actionError')}</p>}
      {isPending && (
        <SkeletonList label={t('members.loading')} count={skeletonRows}>
          <MemberItemSkeleton />
        </SkeletonList>
      )}
      {members?.length === 0 && <p>{t('members.empty')}</p>}
      {shownMembers && shownMembers.length > 0 && (
        <ul className={styles.list}>
          {shownMembers.map((member) => (
            <MemberItem
              key={member.userId}
              member={member}
              motion={getRowMotion(member.userId)}
            >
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
