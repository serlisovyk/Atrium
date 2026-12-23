import { lazy, Suspense } from 'react'
import type { TaskAttachmentsProps } from '../../types'
import { TaskAttachmentsSkeleton } from '../task-attachments-skeleton'

const TaskAttachments = lazy(async () => {
  const module = await import('../task-attachments/task-attachments')

  return { default: module.TaskAttachments }
})

export function TaskAttachmentsSection(props: TaskAttachmentsProps) {
  return (
    <Suspense fallback={<TaskAttachmentsSkeleton />}>
      <TaskAttachments {...props} />
    </Suspense>
  )
}
