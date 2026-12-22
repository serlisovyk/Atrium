import { useTranslation } from 'react-i18next'
import { FILE_RULES } from '@atrium/shared'
import { Button, FileDropZone } from '@atrium/ui'
import type { PictureUploadProps } from '../../types'
import { toMegabytes } from '../../utils/to-megabytes'
import styles from './picture-upload.module.css'

export function PictureUpload(props: PictureUploadProps) {
  const { target, progress, error, isUploading, onFile, onCancel } = props

  const { t } = useTranslation()

  const { mimeTypes, sizeMax } = FILE_RULES[target.purpose]

  const size = toMegabytes(sizeMax)

  const labels = {
    wrongType: t('upload.errors.type'),
    tooLarge: t('upload.errors.size', { size }),
    progress: t('upload.progress'),
  }

  return (
    <div className={styles.upload}>
      <FileDropZone
        label={t('upload.picture.drop')}
        description={t('upload.picture.limits', { size })}
        labels={labels}
        accept={mimeTypes.join(',')}
        maxSize={sizeMax}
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
