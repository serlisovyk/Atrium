import { useState, type FocusEvent, type KeyboardEvent } from 'react'
import { isSendShortcut } from '@shared/forms'
import type { TaskDescriptionMode, TaskDescriptionProps } from '../../types'
import { useSaveTaskField } from '../use-save-task-field'
import { useTaskDraft } from '../use-task-draft'
import { useTaskField } from '../use-task-field'

export function useTaskDescription({
  task,
  projectKey,
  canEdit,
}: TaskDescriptionProps) {
  const {
    restored,
    save: saveDraft,
    discard: discardDraft,
  } = useTaskDraft(task, 'description')

  const { value, error, isDirty, hold, change, commit, discard } = useTaskField({
    task,
    projectKey,
    name: 'description',
    restoredValue: canEdit ? (restored ?? undefined) : undefined,
    onSaved: discardDraft,
  })

  const { saveField } = useSaveTaskField(task, projectKey)

  const [mode, setMode] = useState<TaskDescriptionMode>(isDirty ? 'edit' : 'view')
  const [isRestored, setIsRestored] = useState(isDirty)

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
    discardDraft()
    setIsRestored(false)
    setMode('view')
  }

  const changeText = (nextValue: string) => {
    change(nextValue)
    saveDraft(nextValue === task.description ? '' : nextValue)
  }

  const changeMode = (nextMode: TaskDescriptionMode) => {
    if (nextMode === 'edit') startEditing()
    else finishEditing()
  }

  const toggle = (description: string) => {
    void saveField('description', description)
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
    isRestored: isRestored && isDirty,
    change: changeText,
    changeMode,
    toggle,
    cancelEditing,
    handleBlur,
    handleKeyDown,
  }
}
