import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { canChangeMemberRole, canRemoveMember, MEMBER_ROLES } from '@atrium/shared'
import { Button, ConfirmDialog, ICON_STROKE_WIDTH } from '@atrium/ui'
import { MemberRoleMenu } from '../member-role-menu'
import type { MemberActionsProps } from '../../types'
import styles from './member-actions.module.css'

export function MemberActions(props: MemberActionsProps) {
  const { member, actorRole, onChangeRole, onRemove } = props

  const { t } = useTranslation()

  const [isRemoveOpen, setIsRemoveOpen] = useState(false)

  const { userId, name, role } = member

  const assignableRoles = MEMBER_ROLES.filter((assignableRole) =>
    canChangeMemberRole(actorRole, role, assignableRole),
  )
  const hasRoleMenu = assignableRoles.length > 0
  const canRemove = canRemoveMember(actorRole, role)

  if (!hasRoleMenu && !canRemove) return

  return (
    <div className={styles.actions}>
      {hasRoleMenu && (
        <MemberRoleMenu
          name={name}
          currentRole={role}
          roles={assignableRoles}
          onSelect={(newRole) => onChangeRole(userId, newRole)}
        />
      )}
      {canRemove && (
        <>
          <Button
            variant="ghost"
            aria-label={t('members.remove.label', { name })}
            onClick={() => setIsRemoveOpen(true)}
          >
            <Trash2
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
          </Button>
          <ConfirmDialog
            title={t('members.remove.title')}
            description={t('members.remove.description', { name })}
            confirmLabel={t('members.remove.confirm')}
            cancelLabel={t('common.cancel')}
            closeLabel={t('shell.close')}
            isOpen={isRemoveOpen}
            onConfirm={() => onRemove(userId)}
            onClose={() => setIsRemoveOpen(false)}
          />
        </>
      )}
    </div>
  )
}
