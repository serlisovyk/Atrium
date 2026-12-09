import { useState } from 'react'
import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useDeleteCommentMutation } from '../../queries'
import type { TaskCommentProps } from '../../types'
import { getCommentAccess } from '../../utils'

export function useTaskComment({
  comment,
  task,
  projectKey,
  isArchived,
}: TaskCommentProps) {
  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const { deleteComment, isError: isDeleteFailed } = useDeleteCommentMutation(
    slug,
    projectKey,
    task.number,
  )

  const [isEditing, setIsEditing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const access = getCommentAccess(role, user?.id, comment, isArchived)

  const startEdit = () => setIsEditing(true)
  const stopEdit = () => setIsEditing(false)

  const startDelete = () => setIsDeleting(true)
  const stopDelete = () => setIsDeleting(false)

  const remove = () => {
    deleteComment(comment.id)
  }

  return {
    access,
    isEditing,
    isDeleting,
    isDeleteFailed,
    startEdit,
    stopEdit,
    startDelete,
    stopDelete,
    remove,
  }
}
