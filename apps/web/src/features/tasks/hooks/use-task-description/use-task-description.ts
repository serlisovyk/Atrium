import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type FocusEvent,
  type KeyboardEvent,
} from 'react'
import { isSendShortcut } from '@shared/forms'
import { usePictureInsert } from '@shared/picture-insert'
import type { TaskDescriptionMode, TaskDescriptionProps } from '../../types'
import { useTaskTextField } from '../use-task-text-field'

export function useTaskDescription({
  task,
  projectKey,
  canEdit,
}: TaskDescriptionProps) {
  const pictures = usePictureInsert()

  const {
    value,
    error,
    isDirty,
    isConflicting,
    isSetAside,
    hold,
    change,
    commit,
    select,
    discard,
    showNewValue,
    keepValue,
    restoreValue,
  } = useTaskTextField({
    task,
    projectKey,
    name: 'description',
    canEdit,
    isUploadRunning: pictures.isRunning,
  })

  const sectionRef = useRef<HTMLElement>(null)

  const [mode, setMode] = useState<TaskDescriptionMode>(isDirty ? 'edit' : 'view')
  const [isRestored, setIsRestored] = useState(isDirty)

  const isEditing = mode === 'edit'
  const { isUploading } = pictures

  const commitAfterUploads = useEffectEvent(() => {
    if (!isEditing) commit()
  })

  useEffect(() => {
    if (!isUploading) commitAfterUploads()
  }, [isUploading])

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
    setIsRestored(false)
    setMode('view')
  }

  const changeMode = (nextMode: TaskDescriptionMode) => {
    if (nextMode === 'edit') startEditing()
    else finishEditing()
  }

  const focusField = () => {
    sectionRef.current
      ?.querySelector<HTMLElement>('textarea, input:checked')
      ?.focus()
  }

  const showNew = () => {
    showNewValue()
    setIsRestored(false)
    focusField()
  }

  const keepMine = () => {
    keepValue()
    focusField()
  }

  const restore = () => {
    restoreValue()
    hold()
    setMode('edit')
    focusField()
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
    isRestored: isRestored && isDirty && !isConflicting,
    isConflicting,
    isSetAside,
    sectionRef,
    pictures,
    change,
    changeMode,
    toggle: select,
    showNew,
    keepMine,
    restore,
    cancelEditing,
    handleBlur,
    handleKeyDown,
  }
}
