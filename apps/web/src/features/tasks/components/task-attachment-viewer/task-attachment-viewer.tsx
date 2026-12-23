import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, Dialog, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useArrowKeys } from '../../hooks'
import type { TaskAttachmentViewerProps } from '../../types'
import { TaskAttachmentPicture } from '../task-attachment-picture'
import styles from './task-attachment-viewer.module.css'

export function TaskAttachmentViewer(props: TaskAttachmentViewerProps) {
  const { picture, position, count, onStep, onClose, onRefetch } = props
  const { id, name, url } = picture

  const { t } = useTranslation()

  const hasSeveral = count > 1

  useArrowKeys(onStep)

  return (
    <Dialog
      title={name}
      size="wide"
      closeLabel={t('shell.close')}
      isOpen
      onClose={onClose}
    >
      <div className={styles.viewer}>
        <div className={styles.toolbar}>
          {hasSeveral && (
            <div className={styles.steps}>
              <Button
                variant="ghost"
                aria-label={t('tasks.attachments.previous')}
                onClick={() => onStep(-1)}
              >
                <ChevronLeft
                  className={styles.icon}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </Button>
              <span aria-live="polite">
                {t('tasks.attachments.position', { position, total: count })}
              </span>
              <Button
                variant="ghost"
                aria-label={t('tasks.attachments.next')}
                onClick={() => onStep(1)}
              >
                <ChevronRight
                  className={styles.icon}
                  strokeWidth={ICON_STROKE_WIDTH}
                  aria-hidden="true"
                />
              </Button>
            </div>
          )}
          <Button
            variant="secondary"
            className={styles.original}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink
              className={styles.icon}
              strokeWidth={ICON_STROKE_WIDTH}
              aria-hidden="true"
            />
            {t('tasks.attachments.original')}
          </Button>
        </div>
        <TaskAttachmentPicture
          key={id}
          url={url}
          name={name}
          onRefetch={onRefetch}
        />
      </div>
    </Dialog>
  )
}
