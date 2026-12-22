import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { parseApiError } from '@shared/api'
import { toFormErrorKind } from '@shared/forms'
import { UPLOAD_PROGRESS_MAX } from '../../../../constants'
import { useUploadFileMutation } from '../../../../queries'
import type { PictureRemoval, PictureSave, UploadTarget } from '../../../../types'

export function usePictureSettings(
  target: UploadTarget,
  save: PictureSave,
  removal: PictureRemoval,
) {
  const { t } = useTranslation()

  const changeButtonRef = useRef<HTMLButtonElement>(null)

  const {
    uploadFile,
    cancelUpload,
    progress,
    errorMessage,
    isPending: isUploading,
  } = useUploadFileMutation(target)

  const [isEditing, setIsEditing] = useState(false)
  const [isConfirming, setIsConfirming] = useState(false)

  const saveErrorKind = save.error && toFormErrorKind(parseApiError(save.error).code)
  const saveErrorMessage = saveErrorKind && t(`errors.form.${saveErrorKind}`)

  const zoneProgress = save.isPending ? UPLOAD_PROGRESS_MAX : progress
  const zoneError = errorMessage ?? saveErrorMessage ?? undefined
  const isBusy = isUploading || save.isPending || removal.isPending

  const focusChangeButton = () => changeButtonRef.current?.focus()

  async function changePicture(file: File) {
    save.reset()
    removal.reset()

    const storedFile = await uploadFile(file)

    if (!storedFile) return

    save.setPicture(storedFile.id, {
      onSuccess: () => {
        setIsEditing(false)
        focusChangeButton()
      },
    })
  }

  function toggleEditing() {
    if (isEditing) {
      cancelUpload()
      save.reset()
    }

    setIsEditing(!isEditing)
  }

  function cancel() {
    cancelUpload()
    focusChangeButton()
  }

  function confirmRemoval() {
    removal.removePicture(undefined, { onSuccess: focusChangeButton })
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
    zoneProgress,
    zoneError,
    changePicture,
    toggleEditing,
    cancel,
    confirmRemoval,
    openConfirm,
    closeConfirm,
  }
}
