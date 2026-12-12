import { useId, useRef, useState } from 'react'
import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useDeleteTimeEntryMutation } from '../../queries'
import type { TimeEntryRowProps } from '../../types'
import { getTimeAccess, getTimeEntryAccess } from '../../utils'

export function useTimeEntryRow(props: TimeEntryRowProps) {
  const { entry, task, projectKey, isArchived } = props

  const editorId = useId()

  const editButtonRef = useRef<HTMLButtonElement>(null)

  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const { deleteTimeEntry, isError: isDeleteFailed } = useDeleteTimeEntryMutation(
    slug,
    projectKey,
    task.number,
  )

  const [isEditing, setIsEditing] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  const canLog = getTimeAccess(role, user?.id, task, isArchived)

  const canChange = getTimeEntryAccess(canLog, user?.id, entry)

  const startEdit = () => setIsEditing(true)

  const stopEdit = () => {
    setIsEditing(false)
    editButtonRef.current?.focus()
  }

  const toggleEdit = isEditing ? stopEdit : startEdit

  const startDelete = () => setIsDeleting(true)
  const stopDelete = () => setIsDeleting(false)

  const remove = () => {
    deleteTimeEntry(entry.id)
  }

  return {
    editorId,
    editButtonRef,
    canChange,
    isEditing,
    isDeleting,
    isDeleteFailed,
    toggleEdit,
    stopEdit,
    startDelete,
    stopDelete,
    remove,
  }
}
