import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH } from '@atrium/ui'
import { useOpenCreateTask } from '@features/tasks'
import type { BoardAddButtonProps } from '../../types'
import styles from './board-add-button.module.css'

export function BoardAddButton({ status }: BoardAddButtonProps) {
  const { t } = useTranslation()

  const open = useOpenCreateTask()

  return (
    <Button
      variant="ghost"
      className={styles.button}
      aria-label={t('board.add', { status: status.name })}
      onClick={() => open(status.id)}
    >
      <Plus
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
    </Button>
  )
}
