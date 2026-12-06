import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useMemberActions, useMembers } from '../../hooks'
import { MemberActions } from '../member-actions'
import { MemberItem } from '../member-item'
import type { MemberListProps } from '../../types'
import styles from './member-list.module.css'

export function MemberList({ hasActions = false }: MemberListProps) {
  const { t } = useTranslation()

  const { slug, role } = useWorkspace()

  const { data, isPending, isError, refetch } = useMembers(slug)

  const { isFailed, changeRole, removeMember } = useMemberActions(slug)

  return (
    <>
      {isFailed && <p role="alert">{t('members.actionError')}</p>}
      {isPending && <Spinner label={t('members.loading')} />}
      {data && (
        <ul className={styles.list}>
          {data.members.map((member) => (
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
      {isError && !data && (
        <div className={styles.error}>
          <p role="alert">{t('members.loadError')}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            {t('members.retry')}
          </Button>
        </div>
      )}
    </>
  )
}
