import { useTranslation } from 'react-i18next'
import { Button, FileDropZone } from '@atrium/ui'
import { AVATAR_ACCEPT, AVATAR_SIZE_MAX, AVATAR_SIZE_MAX_MB } from '../../constants'
import type { AvatarUploadProps } from '../../types'
import styles from './avatar-upload.module.css'

export function AvatarUpload(props: AvatarUploadProps) {
  const { progress, error, isUploading, onFile, onCancel } = props

  const { t } = useTranslation()

  const labels = {
    wrongType: t('upload.errors.type'),
    tooLarge: t('upload.errors.size', { size: AVATAR_SIZE_MAX_MB }),
    progress: t('upload.progress'),
  }

  return (
    <div className={styles.upload}>
      <FileDropZone
        label={t('account.avatar.drop')}
        description={t('account.avatar.limits', { size: AVATAR_SIZE_MAX_MB })}
        labels={labels}
        accept={AVATAR_ACCEPT}
        maxSize={AVATAR_SIZE_MAX}
        progress={progress}
        error={error}
        onFile={onFile}
      />
      {isUploading && (
        <Button variant="secondary" className={styles.cancel} onClick={onCancel}>
          {t('upload.cancel')}
        </Button>
      )}
    </div>
  )
}
