import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Avatar, Button, ConfirmDialog } from '@atrium/ui'
import type { AvatarSettingsProps } from '../../types'
import { AvatarUpload } from '../avatar-upload'
import { useAvatarSettings } from './hooks'
import styles from './avatar-settings.module.css'

export function AvatarSettings({ user }: AvatarSettingsProps) {
  const { id, name, email, avatarUrl } = user

  const { t } = useTranslation()

  const uploadId = useId()

  const {
    changeButtonRef,
    isEditing,
    isConfirming,
    isUploading,
    isBusy,
    isRemoveFailed,
    zoneProgress,
    zoneError,
    changeAvatar,
    toggleEditing,
    cancel,
    confirmRemoval,
    openConfirm,
    closeConfirm,
  } = useAvatarSettings()

  return (
    <div className={styles.settings}>
      <div className={styles.identity}>
        <Avatar id={id} name={name} src={avatarUrl} />
        <p className={styles.email}>{email}</p>
      </div>
      <div className={styles.actions}>
        <Button
          ref={changeButtonRef}
          aria-expanded={isEditing}
          aria-controls={uploadId}
          aria-label={t('account.avatar.changeLabel')}
          onClick={toggleEditing}
        >
          {t('account.avatar.change')}
        </Button>
        {avatarUrl && (
          <Button
            variant="ghost"
            disabled={isBusy}
            aria-label={t('account.avatar.removeLabel')}
            onClick={openConfirm}
          >
            {t('account.avatar.remove')}
          </Button>
        )}
      </div>
      <div id={uploadId} hidden={!isEditing}>
        {isEditing && (
          <AvatarUpload
            progress={zoneProgress}
            error={zoneError}
            isUploading={isUploading}
            onFile={(file) => void changeAvatar(file)}
            onCancel={cancel}
          />
        )}
      </div>
      {isRemoveFailed && (
        <p role="alert" className={styles.error}>
          {t('errors.form.GENERAL')}
        </p>
      )}
      <ConfirmDialog
        title={t('account.avatar.removeTitle')}
        description={t('account.avatar.removeDescription')}
        confirmLabel={t('account.avatar.remove')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isConfirming}
        onConfirm={confirmRemoval}
        onClose={closeConfirm}
      />
    </div>
  )
}
