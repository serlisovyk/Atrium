import { useState, type FocusEvent, type KeyboardEvent } from 'react'
import { isSendShortcut } from '@shared/forms'
import type { TaskDescriptionMode, TaskDescriptionProps } from '../../types'
import { useTaskField } from '../use-task-field'

export function useTaskDescription({ task, projectKey }: TaskDescriptionProps) {
  const { value, error, hold, change, commit, discard } = useTaskField({
    task,
    projectKey,
    name: 'description',
  })

  const [mode, setMode] = useState<TaskDescriptionMode>('view')

  const isEditing = mode === 'edit'

  const startEditing = () => {
    hold()
    setMode('edit')
  }

  const finishEditing = () => {
    commit()
    setMode('view')
  }

  const cancelEditing = () => {
    discard()
    setMode('view')
  }

  const changeMode = (nextMode: TaskDescriptionMode) => {
    if (nextMode === 'edit') startEditing()
    else finishEditing()
  }

  const handleBlur = (event: FocusEvent<HTMLElement>) => {
    if (!isEditing) return

    if (event.currentTarget.contains(event.relatedTarget)) return

    finishEditing()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (isSendShortcut(event)) {
      event.preventDefault()
      finishEditing()
    }

    if (event.key === 'Escape') {
      event.preventDefault()
      cancelEditing()
    }
  }

  return {
    value,
    error,
    isEditing,
    change,
    changeMode,
    handleBlur,
    handleKeyDown,
  }
}
