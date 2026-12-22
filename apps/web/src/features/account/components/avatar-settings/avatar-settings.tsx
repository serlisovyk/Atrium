import { useTranslation } from 'react-i18next'
import { Avatar } from '@atrium/ui'
import { PictureSettings } from '@shared/upload'
import { AVATAR_UPLOAD_TARGET } from '../../constants'
import { useRemoveAvatarMutation, useSetAvatarMutation } from '../../queries'
import type { AvatarSettingsProps } from '../../types'
import styles from './avatar-settings.module.css'

export function AvatarSettings({ user }: AvatarSettingsProps) {
  const { id, name, email, avatarUrl } = user

  const { t } = useTranslation()

  const {
    setAvatar,
    isPending: isSaving,
    error: saveError,
    reset: resetSave,
  } = useSetAvatarMutation()
  const {
    removeAvatar,
    isPending: isRemoving,
    isError: isRemoveFailed,
    reset: resetRemove,
  } = useRemoveAvatarMutation()

  const texts = {
    changeLabel: t('account.avatar.changeLabel'),
    removeLabel: t('account.avatar.removeLabel'),
    removeTitle: t('account.avatar.removeTitle'),
    removeDescription: t('account.avatar.removeDescription'),
  }
  const save = {
    setPicture: setAvatar,
    isPending: isSaving,
    error: saveError,
    reset: resetSave,
  }
  const removal = {
    removePicture: removeAvatar,
    isPending: isRemoving,
    isError: isRemoveFailed,
    reset: resetRemove,
  }

  return (
    <PictureSettings
      target={AVATAR_UPLOAD_TARGET}
      picture={<Avatar id={id} name={name} src={avatarUrl} size="lg" />}
      details={<p className={styles.email}>{email}</p>}
      hasPicture={avatarUrl !== null}
      canChange
      texts={texts}
      save={save}
      removal={removal}
    />
  )
}
