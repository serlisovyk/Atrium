import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ConfirmDialog } from '@atrium/ui'
import type { PictureControlsProps } from '../../types'
import { PictureUpload } from '../picture-upload'
import { usePictureSettings } from './hooks'
import styles from './picture-controls.module.css'

export function PictureControls(props: PictureControlsProps) {
  const { target, hasPicture, texts, save, removal } = props

  const { t } = useTranslation()

  const uploadId = useId()

  const {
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
  } = usePictureSettings(target, save, removal)

  return (
    <>
      <div className={styles.actions}>
        <Button
          ref={changeButtonRef}
          aria-expanded={isEditing}
          aria-controls={uploadId}
          aria-label={texts.changeLabel}
          onClick={toggleEditing}
        >
          {t('upload.picture.change')}
        </Button>
        {hasPicture && (
          <Button
            variant="ghost"
            disabled={isBusy}
            aria-label={texts.removeLabel}
            onClick={openConfirm}
          >
            {t('upload.picture.remove')}
          </Button>
        )}
      </div>
      <div id={uploadId} hidden={!isEditing}>
        {isEditing && (
          <PictureUpload
            target={target}
            progress={zoneProgress}
            error={zoneError}
            isUploading={isUploading}
            onFile={(file) => void changePicture(file)}
            onCancel={cancel}
          />
        )}
      </div>
      {removal.isError && (
        <p role="alert" className={styles.error}>
          {t('errors.form.GENERAL')}
        </p>
      )}
      <ConfirmDialog
        title={texts.removeTitle}
        description={texts.removeDescription}
        confirmLabel={t('upload.picture.remove')}
        cancelLabel={t('common.cancel')}
        closeLabel={t('shell.close')}
        isOpen={isConfirming}
        onConfirm={confirmRemoval}
        onClose={closeConfirm}
      />
    </>
  )
}
