import { useTranslation } from 'react-i18next'
import { LoadError, Spinner } from '@atrium/ui'
import { useAttachmentPicture } from '../../hooks'
import type { TaskAttachmentPictureProps } from '../../types'
import styles from './task-attachment-picture.module.css'

export function TaskAttachmentPicture(props: TaskAttachmentPictureProps) {
  const { url, name, onRefetch } = props

  const { t } = useTranslation()

  const {
    isBroken,
    isFailed,
    isSpinning,
    isLoading,
    handleLoad,
    handleError,
    retry,
  } = useAttachmentPicture(url, onRefetch)

  return (
    <div className={styles.stage}>
      {!isBroken && (
        <img
          className={styles.image}
          src={url}
          alt={name}
          draggable={false}
          data-loading={isLoading || undefined}
          onLoad={handleLoad}
          onError={handleError}
        />
      )}
      {isSpinning && <Spinner label={t('tasks.attachments.pictureLoading')} />}
      {isFailed && (
        <LoadError
          message={t('tasks.attachments.pictureError')}
          retryLabel={t('common.retry')}
          onRetry={retry}
        />
      )}
    </div>
  )
}
