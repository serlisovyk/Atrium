import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge, Button, ConfirmDialog, ICON_STROKE_WIDTH } from '@atrium/ui'
import { formatDate } from '@shared/utils/format-date'
import type { InviteItemProps } from '../../types'
import styles from './invite-item.module.css'

export function InviteItem(props: InviteItemProps) {
  const { invite, motion, onRevoke } = props

  const { t, i18n } = useTranslation()

  const [isRevokeOpen, setIsRevokeOpen] = useState(false)

  const { id, role, expiresAt, maxUses, usedCount, createdBy } = invite

  const roleLabel = t(`roles.${role}`)
  const date = formatDate(expiresAt, i18n.language)

  return (
    <li className={styles.item} data-row-motion={motion}>
      <Badge>{roleLabel}</Badge>
      <div className={styles.details}>
        <p>{t('invites.item.expires', { date })}</p>
        <p className={styles.meta}>
          {maxUses === null
            ? t('invites.item.usesUnlimited', { count: usedCount })
            : t('invites.item.uses', { count: usedCount, max: maxUses })}
        </p>
        <p className={styles.meta}>
          {t('invites.item.author', { name: createdBy.name })}
        </p>
      </div>
      <Button
        variant="ghost"
        aria-label={t('invites.revoke.label', { role: roleLabel })}
        onClick={() => setIsRevokeOpen(true)}
      >
        <Trash2
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
      </Button>
      <ConfirmDialog
        title={t('invites.revoke.title')}
        description={t('invites.revoke.description')}
        confirmLabel={t('invites.revoke.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isRevokeOpen}
        onConfirm={() => onRevoke(id)}
        onClose={() => setIsRevokeOpen(false)}
      />
    </li>
  )
}
