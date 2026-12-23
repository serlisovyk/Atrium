import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useTranslateFieldError } from '@shared/forms'
import { useShowToast } from '@shared/toast'
import { toSavedText } from '@shared/utils/to-saved-text'
import type { TaskFieldHeldValue, UseTaskFieldProps } from '../../types'
import {
  isUntouchedValue,
  settleHeldValue,
  toConflictValue,
  toHeldValue,
  toTaskFormValues,
} from '../../utils'
import { useCommitOnUnmount } from '../use-commit-on-unmount'
import { useEstimateUnits } from '../use-estimate-units'
import { useSaveTaskField } from '../use-save-task-field'

export function useTaskField(props: UseTaskFieldProps) {
  const { task, projectKey, name, restoredValue, restoredBase, onSaved } = props
  const { isUploadRunning } = props

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const showToast = useShowToast()

  const units = useEstimateUnits()

  const { saveField } = useSaveTaskField(task, projectKey)

  const isMountedRef = useRef(false)
  const sendingRef = useRef<string | null>(null)
  const typedRef = useRef(restoredValue)

  const serverValue = toTaskFormValues(task, units)[name]

  const [held, setHeld] = useState<TaskFieldHeldValue | null>(() => {
    if (restoredValue === undefined || restoredValue === serverValue) return null

    const base = toHeldValue(
      restoredBase?.text ?? serverValue,
      restoredBase?.updatedAt ?? task.updatedAt,
    )

    return { ...base, current: restoredValue }
  })
  const [errorCode, setErrorCode] = useState<string>()
  const [setAsideValue, setSetAsideValue] = useState<string>()

  useEffect(() => {
    isMountedRef.current = true

    return () => {
      isMountedRef.current = false
    }
  }, [])

  const isText = name === 'title' || name === 'description'
  const isFollowing =
    held === null ||
    (isText && isUntouchedValue(held) && held.updatedAt <= task.updatedAt)
  const freshValue = toHeldValue(serverValue, task.updatedAt)
  const editedValue = isFollowing ? freshValue : held
  const value = editedValue.current
  const isDirty = held !== null && held.current !== (held.sent ?? held.original)
  const isConflicting = held?.isConflicting ?? false
  const isSetAside = setAsideValue !== undefined
  const error = translateFieldError(errorCode)

  const hold = () => {
    setHeld((current) => current ?? freshValue)
  }

  const change = (nextValue: string) => {
    const base = {
      text: editedValue.sent ?? editedValue.original,
      updatedAt: editedValue.updatedAt,
    }

    typedRef.current = nextValue
    setHeld({ ...editedValue, current: nextValue })
    setSetAsideValue(undefined)
    setErrorCode(undefined)

    return base
  }

  const prepare = (text: string) => {
    const saved = toSavedText(
      text,
      (key) => isMountedRef.current && Boolean(isUploadRunning?.(key)),
    )

    if (saved !== null && saved !== text) {
      typedRef.current = saved
      setHeld((current) => current && { ...current, current: saved })
    }

    return saved
  }

  const send = async (text: string, original: string, updatedAt: string) => {
    const nextValue = prepare(text)

    if (nextValue === null) return

    sendingRef.current = nextValue
    setHeld(
      (current) => current && { ...current, sent: nextValue, isConflicting: false },
    )

    const base = isText ? { field: name, text: original, updatedAt } : undefined
    const result = await saveField(name, nextValue, base)
    const { failure, conflictTask } = result

    if (sendingRef.current === nextValue) sendingRef.current = null

    setErrorCode(failure)

    if (failure !== undefined) {
      setHeld((current) => current && { ...current, sent: null })

      return
    }

    const conflictValue = conflictTask && toTaskFormValues(conflictTask, units)[name]
    const isSaved = result.isSaved || conflictValue === nextValue.trim()

    setHeld((current) => {
      if (current?.sent !== nextValue) return current

      if (conflictTask && !isSaved) {
        return toConflictValue(
          current,
          toTaskFormValues(conflictTask, units)[name],
          conflictTask.updatedAt,
        )
      }

      const settled = settleHeldValue(current, nextValue, { ...result, isSaved })

      if (settled || !isText || !isSaved) return settled

      return toHeldValue(nextValue.trim(), result.updatedAt ?? current.updatedAt)
    })

    if (isSaved && typedRef.current === nextValue) onSaved?.()

    if (conflictTask && !isSaved && !isMountedRef.current) {
      showToast(t('errors.form.TASK_EDIT_CONFLICT'))
    }
  }

  const commit = () => {
    if (!held || held.isConflicting) return

    const current = prepare(held.current)

    if (current === null || sendingRef.current === current) return

    const original = held.sent ?? held.original

    if (current === original) {
      if (held.sent === null) setHeld(null)

      return
    }

    void send(current, original, held.updatedAt)
  }

  const select = (nextValue: string) => {
    const base = change(nextValue)

    if (!isConflicting) void send(nextValue, base.text, base.updatedAt)

    return base
  }

  const discard = () => {
    setHeld(null)
    setSetAsideValue(undefined)
    setErrorCode(undefined)
  }

  const showNewValue = () => {
    setSetAsideValue(held?.current)
    setHeld(null)
  }

  const keepValue = () => {
    if (!held) return

    void send(held.current, held.original, held.updatedAt)
  }

  const restoreValue = () => {
    if (setAsideValue === undefined) return

    typedRef.current = setAsideValue
    setHeld({ ...freshValue, current: setAsideValue })
    setSetAsideValue(undefined)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      event.currentTarget.blur()
    }

    if (event.key === 'Escape' && isDirty) {
      event.preventDefault()
      discard()
    }
  }

  useCommitOnUnmount(commit)

  return {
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
    handleKeyDown,
  }
}
