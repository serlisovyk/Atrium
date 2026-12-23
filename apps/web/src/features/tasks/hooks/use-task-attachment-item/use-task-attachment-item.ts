import { useState } from 'react'
import { useWorkspace } from '@features/workspaces'
import { useRemoveAttachmentMutation } from '../../queries'
import type { TaskAttachmentItemProps } from '../../types'

export function useTaskAttachmentItem(props: TaskAttachmentItemProps) {
  const { attachment, task, projectKey, onRemoved } = props

  const { slug } = useWorkspace()

  const { removeAttachment, isError: isRemoveFailed } = useRemoveAttachmentMutation(
    slug,
    projectKey,
    task.number,
  )

  const [isConfirming, setIsConfirming] = useState(false)

  const startRemove = () => setIsConfirming(true)
  const stopRemove = () => setIsConfirming(false)

  const remove = async () => {
    try {
      await removeAttachment(attachment.id)
      onRemoved()
    } catch {
      return
    }
  }

  const confirmRemove = () => {
    void remove()
  }

  return { isConfirming, isRemoveFailed, startRemove, stopRemove, confirmRemove }
}
