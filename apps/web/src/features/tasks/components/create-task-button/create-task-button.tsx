import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@atrium/ui'
import { useCanCreateTask, useCloseCreateTask, useOpenCreateTask } from '../../hooks'
import type { CreateTaskButtonProps } from '../../types'
import { CreateTaskDialog } from '../create-task-dialog'

export function CreateTaskButton({ projectKey, hasSprints }: CreateTaskButtonProps) {
  const { t } = useTranslation()

  const canCreate = useCanCreateTask()

  const open = useOpenCreateTask()
  const close = useCloseCreateTask()

  useEffect(() => close, [close])

  if (!canCreate) return

  return (
    <>
      <Button variant="primary" onClick={() => open()}>
        {t('tasks.create.title')}
      </Button>
      <CreateTaskDialog projectKey={projectKey} hasSprints={hasSprints} />
    </>
  )
}
