import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useTranslateFieldError } from '@shared/forms'
import type { TaskFieldHeldValue, UseTaskFieldProps } from '../../types'
import { toTaskFormValues } from '../../utils'
import { useEstimateUnits } from '../use-estimate-units'
import { useSaveTaskField } from '../use-save-task-field'

export function useTaskField(props: UseTaskFieldProps) {
  const { task, projectKey, name } = props

  const translateFieldError = useTranslateFieldError()

  const units = useEstimateUnits()

  const { saveField } = useSaveTaskField(task, projectKey)

  const [held, setHeld] = useState<TaskFieldHeldValue | null>(null)
  const [errorCode, setErrorCode] = useState<string>()

  const serverValue = toTaskFormValues(task, units)[name]

  const value = held?.current ?? serverValue
  const isDirty = held !== null && held.current !== held.original
  const error = translateFieldError(errorCode)

  const hold = () => {
    setHeld((current) => current ?? { original: serverValue, current: serverValue })
  }

  const change = (nextValue: string) => {
    setHeld((current) => ({
      original: current?.original ?? serverValue,
      current: nextValue,
    }))
    setErrorCode(undefined)
  }

  const save = async (nextValue: string) => {
    const failure = await saveField(name, nextValue)

    setErrorCode(failure)

    if (failure === undefined) setHeld(null)
  }

  const commit = () => {
    if (!held) return

    if (!isDirty) {
      setHeld(null)

      return
    }

    void save(held.current)
  }

  const select = (nextValue: string) => {
    change(nextValue)

    void save(nextValue)
  }

  const discard = () => {
    setHeld(null)
    setErrorCode(undefined)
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

  const commitRef = useRef(commit)

  useEffect(() => {
    commitRef.current = commit
  })

  useEffect(() => () => commitRef.current(), [])

  return { value, error, hold, change, commit, select, discard, handleKeyDown }
}
