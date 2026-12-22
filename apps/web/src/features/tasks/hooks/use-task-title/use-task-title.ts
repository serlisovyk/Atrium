import { useRef, useState } from 'react'
import type { TaskTitleProps } from '../../types'
import { useTaskTextField } from '../use-task-text-field'

export function useTaskTitle({ task, projectKey, canEdit }: TaskTitleProps) {
  const field = useTaskTextField({ task, projectKey, name: 'title', canEdit })

  const inputRef = useRef<HTMLTextAreaElement>(null)

  const [isRestored, setIsRestored] = useState(field.isDirty)

  const focusInput = () => inputRef.current?.focus()

  const discardDraft = () => {
    field.discard()
    setIsRestored(false)
    focusInput()
  }

  const showNewValue = () => {
    field.showNewValue()
    setIsRestored(false)
    focusInput()
  }

  const keepValue = () => {
    field.keepValue()
    focusInput()
  }

  const restoreValue = () => {
    field.restoreValue()
    focusInput()
  }

  return {
    ...field,
    inputRef,
    isRestored: isRestored && field.isDirty && !field.isConflicting,
    discardDraft,
    showNewValue,
    keepValue,
    restoreValue,
  }
}
