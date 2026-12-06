import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { Button, Spinner } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useTransferWorkspace } from '../../hooks'
import { useMembersQuery } from '../../queries'
import { TransferMemberOption } from '../transfer-member-option'
import type { TransferWorkspaceFormProps } from '../../types'
import styles from './transfer-workspace-form.module.css'

export function TransferWorkspaceForm({ onCancel }: TransferWorkspaceFormProps) {
  const { t } = useTranslation()

  const groupName = useId()

  const { slug } = useWorkspace()

  const { members, isLoading, isError, refetch } = useMembersQuery(slug)

  const { isLoading: isTransferring, isFailed, transfer } = useTransferWorkspace()

  const [selectedUserId, setSelectedUserId] = useState('')

  const candidates =
    members?.filter(({ role }) => role !== WORKSPACE_ROLE.OWNER) ?? []
  const hasCandidates = candidates.length > 0
  const isConfirmDisabled = selectedUserId === '' || isTransferring

  return (
    <div className={styles.form}>
      {isLoading && <Spinner label={t('members.loading')} />}
      {members && hasCandidates && (
        <fieldset className={styles.group}>
          <legend className={styles.legend}>{t('members.transfer.legend')}</legend>
          <ul className={styles.list}>
            {candidates.map((member) => (
              <TransferMemberOption
                key={member.userId}
                member={member}
                groupName={groupName}
                isChecked={member.userId === selectedUserId}
                onSelect={setSelectedUserId}
              />
            ))}
          </ul>
        </fieldset>
      )}
      {members && !hasCandidates && <p>{t('members.transfer.empty')}</p>}
      {isError && !members && (
        <div className={styles.error}>
          <p role="alert">{t('members.loadError')}</p>
          <Button variant="secondary" onClick={() => void refetch()}>
            {t('members.retry')}
          </Button>
        </div>
      )}
      {isFailed && <p role="alert">{t('members.actionError')}</p>}
      <div className={styles.buttons}>
        <Button variant="secondary" onClick={onCancel}>
          {t('members.cancel')}
        </Button>
        <Button
          variant="primary"
          disabled={isConfirmDisabled}
          onClick={() => transfer(selectedUserId)}
        >
          {t('members.transfer.submit')}
        </Button>
      </div>
    </div>
  )
}
