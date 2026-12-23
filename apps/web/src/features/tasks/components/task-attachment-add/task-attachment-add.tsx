import { Paperclip } from 'lucide-react'
import { useRef, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import type { TaskAttachmentAddProps } from '../../types'
import styles from './task-attachment-add.module.css'

export function TaskAttachmentAdd({ onFiles }: TaskAttachmentAddProps) {
  const { t } = useTranslation()

  const inputRef = useRef<HTMLInputElement>(null)

  const openPicker = () => inputRef.current?.click()

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    onFiles([...(event.target.files ?? [])])
    event.target.value = ''
  }

  return (
    <div>
      <Button variant="secondary" className={styles.button} onClick={openPicker}>
        <Paperclip
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        {t('tasks.attachments.add')}
      </Button>
      <input ref={inputRef} type="file" multiple hidden onChange={handleChange} />
    </div>
  )
}
