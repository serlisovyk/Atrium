import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseApiError } from '@shared/api'
import { toFormErrorKind } from '@shared/forms'
import { UPLOAD_PROGRESS_MAX, useUploadFileMutation } from '@shared/upload'
import { AVATAR_UPLOAD_TARGET } from '../../../../constants'
import { useRemoveAvatarMutation, useSetAvatarMutation } from '../../../../queries'

export function useAvatarSettings() {
  const { t } = useTranslation()

  const changeButtonRef = useRef<HTMLButtonElement>(null)

  const {
    uploadFile,
    cancelUpload,
    progress,
    errorMessage,
    isPending: isUploading,
  } = useUploadFileMutation(AVATAR_UPLOAD_TARGET)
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

  const [isEditing, setIsEditing] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)

  const saveErrorKind = saveError && toFormErrorKind(parseApiError(saveError).code)
  const saveErrorMessage = saveErrorKind && t(`errors.form.${saveErrorKind}`)

  const zoneProgress = isSaving ? UPLOAD_PROGRESS_MAX : progress
  const zoneError = errorMessage ?? saveErrorMessage ?? undefined
  const isBusy = isUploading || isSaving || isRemoving

  const focusChangeButton = () => changeButtonRef.current?.focus()

  async function changeAvatar(file: File) {
    resetSave()
    resetRemove()

    const storedFile = await uploadFile(file)

    if (!storedFile) return

    setAvatar(storedFile.id, {
      onSuccess: () => {
        setIsEditing(false)
        focusChangeButton()
      },
    })
  }

  function toggleEditing() {
    if (isEditing) {
      cancelUpload()
      resetSave()
    }

    setIsEditing(!isEditing)
  }

  function cancel() {
    cancelUpload()
    focusChangeButton()
  }

  function confirmRemoval() {
    removeAvatar(undefined, { onSuccess: focusChangeButton })
  }

  function openConfirm() {
    setIsConfirming(true)
  }

  function closeConfirm() {
    setIsConfirming(false)
  }

  return {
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
  }
}
