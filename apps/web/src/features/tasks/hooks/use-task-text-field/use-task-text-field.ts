import type { KeyboardEvent } from 'react'
import type { DraftBase } from '@shared/drafts'
import type { UseTaskTextFieldProps } from '../../types'
import { useTaskDraft } from '../use-task-draft'
import { useTaskField } from '../use-task-field'

export function useTaskTextField(props: UseTaskTextFieldProps) {
  const { task, projectKey, name, canEdit, isUploadRunning } = props

  const { restored, restoredBase, save, discard } = useTaskDraft(task, name)

  const field = useTaskField({
    task,
    projectKey,
    name,
    restoredValue: canEdit ? (restored ?? undefined) : undefined,
    restoredBase,
    isUploadRunning,
    onSaved: discard,
  })

  const saveDraft = (text: string, base: DraftBase) => {
    save(text === task[name] ? '' : text, base)
  }

  const change = (nextValue: string) => {
    saveDraft(nextValue, field.change(nextValue))
  }

  const select = (nextValue: string) => {
    saveDraft(nextValue, field.select(nextValue))
  }

  const discardEdit = () => {
    field.discard()
    discard()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape' && field.isDirty) discard()

    field.handleKeyDown(event)
  }

  return { ...field, change, select, discard: discardEdit, handleKeyDown }
}
