import { useTranslation } from 'react-i18next'
import type { PictureInsertStatusProps } from '../../types'
import styles from './picture-insert-status.module.css'

export function PictureInsertStatus(props: PictureInsertStatusProps) {
  const { isUploading, failures } = props

  const { t } = useTranslation()

  return (
    <>
      {isUploading && (
        <p role="status" className={styles.status}>
          {t('upload.textPicture.uploading')}
        </p>
      )}
      {failures.map(({ key, name, text }) => (
        <p key={key} role="alert" className={styles.failure}>
          {name}: {text}
        </p>
      ))}
    </>
  )
}
