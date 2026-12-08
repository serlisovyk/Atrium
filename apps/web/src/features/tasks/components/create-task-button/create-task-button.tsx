import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useWorkspace } from '@features/workspaces'
import { TASK_EDITOR_ROLES } from '../../constants'
import { useCloseCreateTask, useOpenCreateTask } from '../../hooks'
import type { CreateTaskButtonProps } from '../../types'
import { CreateTaskDialog } from '../create-task-dialog'

export function CreateTaskButton({ projectKey }: CreateTaskButtonProps) {
  const { t } = useTranslation()

  const { role } = useWorkspace()

  const open = useOpenCreateTask()
  const close = useCloseCreateTask()

  useEffect(() => close, [close])

  if (!TASK_EDITOR_ROLES.includes(role)) return

  return (
    <>
      <Button variant="primary" onClick={open}>
        {t('tasks.create.title')}
      </Button>
      <CreateTaskDialog projectKey={projectKey} />
    </>
  )
}
