import { zodResolver } from '@hookform/resolvers/zod'
import { useRef, useState, type BaseSyntheticEvent } from 'react'
import {
  useForm,
  type ChangeHandler,
  type FieldValues,
  type Path,
} from 'react-hook-form'
import { ZOD_RESOLVER_OPTIONS } from '../../constants'
import type { FormErrorKind, UseFormControllerProps } from '../../types'
import { applyFieldErrors, toFormErrorKind } from '../../utils'
import { useLinkedFields } from '../use-linked-fields'
import { useRestoreFocus } from '../use-restore-focus'

export function useFormController<Values extends FieldValues>(
  props: UseFormControllerProps<Values>,
) {
  const {
    schema,
    defaultValues,
    fields,
    parseError,
    onSubmit,
    onSuccess,
    isResetOnSuccess = false,
  } = props

  const {
    register: registerField,
    handleSubmit,
    setError,
    getFieldState,
    getValues,
    reset,
    setValue,
    control,
    formState,
  } = useForm<Values>({
    resolver: zodResolver(schema, ZOD_RESOLVER_OPTIONS),
    defaultValues,
  })

  const isSubmittingRef = useRef(false)

  const [formError, setFormError] = useState<FormErrorKind>()

  const { isSubmitting, isSubmitted } = formState

  const rememberFocus = useRestoreFocus(isSubmitting)

  const { linkChange } = useLinkedFields({
    fields,
    getValues,
    setValue,
    isSubmitted,
  })

  const fieldNames = fields.map(({ name }) => name)

  const register = (name: Path<Values>) => {
    const registration = registerField(name)

    const handleChange: ChangeHandler = (event) => {
      const result = registration.onChange(event)

      linkChange(name)

      return result
    }

    return { ...registration, onChange: handleChange }
  }

  const getFieldError = (name: Path<Values>) => {
    return getFieldState(name, formState).error?.message
  }

  const showError = (error: unknown) => {
    const { code, fieldErrors } = parseError(error)

    const hasFieldErrors = applyFieldErrors(setError, fieldNames, fieldErrors)

    if (hasFieldErrors) return

    setFormError(toFormErrorKind(code))
  }

  const send = async (values: Values) => {
    try {
      await onSubmit(values)
    } catch (error) {
      showError(error)

      return false
    }

    return true
  }

  const submitValues = async (values: Values) => {
    if (isSubmittingRef.current) return

    isSubmittingRef.current = true

    rememberFocus()

    setFormError(undefined)

    try {
      const isSent = await send(values)

      if (isSent) {
        if (isResetOnSuccess) reset()

        await onSuccess?.(values)
      }
    } finally {
      isSubmittingRef.current = false
    }
  }

  const submit = (event?: BaseSyntheticEvent) => {
    void handleSubmit(submitValues)(event)
  }

  return { register, control, getFieldError, formError, isSubmitting, submit }
}
