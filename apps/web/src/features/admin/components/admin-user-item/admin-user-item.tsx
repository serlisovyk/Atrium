import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Badge, Button, ConfirmDialog, Highlight } from '@atrium/ui'
import { formatDate } from '@shared/utils/format-date'
import { useResetLinkMutation, useUnbanUserMutation } from '../../queries'
import { BanUserDialog } from '../ban-user-dialog'
import { ResetLinkDialog } from '../reset-link-dialog'
import type { AdminUserItemProps } from '../../types'
import styles from './admin-user-item.module.css'

export function AdminUserItem(props: AdminUserItemProps) {
  const { user, isOwn, searchTerm, motion } = props

  const { t, i18n } = useTranslation()

  const [isBanOpen, setIsBanOpen] = useState(false)
  const [isUnbanOpen, setIsUnbanOpen] = useState(false)

  const { unbanUser, isError: isUnbanFailed } = useUnbanUserMutation()

  const {
    createResetLink,
    resetLink,
    clearResetLink,
    isPending: isLinkPending,
    isError: isLinkFailed,
  } = useResetLinkMutation()

  const { id, name, email, avatarUrl, createdAt, bannedAt, banReason } = user

  const isBanned = bannedAt !== null
  const canBan = !isOwn && !isBanned
  const canUnban = !isOwn && isBanned
  const isFailed = isUnbanFailed || isLinkFailed

  return (
    <li className={styles.item} data-row-motion={motion}>
      <Avatar id={id} name={name} src={avatarUrl} />
      <div className={styles.details}>
        <p className={styles.name}>
          <Highlight text={name} query={searchTerm} />
        </p>
        <p className={styles.meta}>
          <Highlight text={email} query={searchTerm} />
        </p>
        <p className={styles.meta}>
          {t('admin.users.item.registered', {
            date: formatDate(createdAt, i18n.language),
          })}
        </p>
        {isBanned && (
          <>
            <p className={styles.banned}>
              <Badge>{t('admin.users.item.banned')}</Badge>
              <span className={styles.meta}>
                {t('admin.users.item.bannedAt', {
                  date: formatDate(bannedAt, i18n.language),
                })}
              </span>
            </p>
            {banReason && (
              <p>{t('admin.users.item.reason', { reason: banReason })}</p>
            )}
          </>
        )}
        {isFailed && <p role="alert">{t('admin.users.actionError')}</p>}
      </div>
      <div className={styles.actions}>
        {!isOwn && (
          <Button
            variant="secondary"
            disabled={isLinkPending}
            aria-label={t('admin.users.item.resetLink', { name })}
            onClick={() => createResetLink(id)}
          >
            {t('admin.users.item.resetLinkShort')}
          </Button>
        )}
        {canBan && (
          <Button
            variant="secondary"
            aria-label={t('admin.users.item.ban', { name })}
            onClick={() => setIsBanOpen(true)}
          >
            {t('admin.users.item.banShort')}
          </Button>
        )}
        {canUnban && (
          <Button
            variant="secondary"
            aria-label={t('admin.users.item.unban', { name })}
            onClick={() => setIsUnbanOpen(true)}
          >
            {t('admin.users.item.unbanShort')}
          </Button>
        )}
      </div>
      <BanUserDialog
        user={user}
        isOpen={isBanOpen}
        onClose={() => setIsBanOpen(false)}
      />
      <ConfirmDialog
        title={t('admin.users.unban.title')}
        description={t('admin.users.unban.description', { name })}
        confirmLabel={t('admin.users.unban.confirm')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isUnbanOpen}
        onConfirm={() => unbanUser(id)}
        onClose={() => setIsUnbanOpen(false)}
      />
      <ResetLinkDialog link={resetLink} onClose={clearResetLink} />
    </li>
  )
}
