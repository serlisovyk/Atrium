import { Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, ICON_STROKE_WIDTH, Menu, MenuItem } from '@atrium/ui'
import { useOpenCreateTask, useOpenCreateTaskFromTemplate } from '@features/tasks'
import { useHasTaskTemplates } from '../../hooks'
import type { BoardAddButtonProps } from '../../types'
import styles from './board-add-button.module.css'

export function BoardAddButton({ status, projectKey }: BoardAddButtonProps) {
  const { t } = useTranslation()

  const hasTemplates = useHasTaskTemplates(projectKey)

  const open = useOpenCreateTask()
  const openFromTemplate = useOpenCreateTaskFromTemplate()

  const label = t('board.add', { status: status.name })

  const icon = (
    <Plus
      className={styles.icon}
      strokeWidth={ICON_STROKE_WIDTH}
      aria-hidden="true"
    />
  )

  if (hasTemplates) {
    return (
      <div className={styles.menu}>
        <Menu label={label} trigger={icon}>
          <MenuItem onSelect={() => open(status.id)}>
            {t('tasks.create.title')}
          </MenuItem>
          <MenuItem onSelect={() => openFromTemplate(status.id)}>
            {t('board.fromTemplate')}
          </MenuItem>
        </Menu>
      </div>
    )
  }

  return (
    <Button
      variant="ghost"
      className={styles.button}
      aria-label={label}
      onClick={() => open(status.id)}
    >
      {icon}
    </Button>
  )
}
