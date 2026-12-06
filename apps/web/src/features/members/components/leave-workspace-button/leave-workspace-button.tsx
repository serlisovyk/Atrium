import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { WORKSPACE_ROLE } from '@atrium/shared'
import { Button } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { useLeaveWorkspace } from '../../hooks'
import { MemberConfirmDialog } from '../member-confirm-dialog'
import styles from './leave-workspace-button.module.css'

export function LeaveWorkspaceButton() {
  const { t } = useTranslation()

  const { name, role } = useWorkspace()

  const { isFailed, leave } = useLeaveWorkspace()

  const [isOpen, setIsOpen] = useState(false)

  const canLeave = role !== WORKSPACE_ROLE.OWNER

  if (!canLeave) return

  return (
    <div className={styles.leave}>
      {isFailed && <p role="alert">{t('members.actionError')}</p>}
      <Button variant="secondary" onClick={() => setIsOpen(true)}>
        {t('members.leave.label')}
      </Button>
      <MemberConfirmDialog
        title={t('members.leave.title')}
        description={t('members.leave.description', { name })}
        confirmLabel={t('members.leave.confirm')}
        isOpen={isOpen}
        onConfirm={leave}
        onClose={() => setIsOpen(false)}
      />
    </div>
  )
}
