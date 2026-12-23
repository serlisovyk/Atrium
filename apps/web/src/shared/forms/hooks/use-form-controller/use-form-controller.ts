import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState, type BaseSyntheticEvent } from 'react'
import {
  useForm,
  type ChangeHandler,
  type FieldValues,
  type Path,
} from 'react-hook-form'
import { UPLOADING_ERROR_CODE, ZOD_RESOLVER_OPTIONS } from '../../constants'
import type { FormErrorKind, UseFormControllerProps } from '../../types'
import { applyFieldErrors, findUploadingFields, toFormErrorKind } from '../../utils'
import { useLinkedFields } from '../use-linked-fields'
import { useRestoreFocus } from '../use-restore-focus'

export function useFormController<Values extends FieldValues>(
  props: UseFormControllerProps<Values>,
) {
  const {
    schema,
    defaultValues,
    initialValues,
    fields,
    parseError,
    onSubmit,
    onChange,
    onSuccess,
    isResetOnSuccess = false,
    isUploadRunning,
  } = props

  const {
    register: registerField,
    handleSubmit,
    setError,
    getFieldState,
    getValues,
    subscribe,
    reset,
    setValue,
    control,
    formState,
  } = useForm<Values>({
    resolver: zodResolver(schema, ZOD_RESOLVER_OPTIONS),
    defaultValues: initialValues ?? defaultValues,
  })

  const isSubmittingRef = useRef(false)

  const onChangeRef = useRef(onChange)

  useEffect(() => {
    onChangeRef.current = onChange
  })

  useEffect(() => {
    return subscribe({
      formState: { values: true },
      callback: ({ values }) => onChangeRef.current?.(values),
    })
  }, [subscribe])

  const [formError, setFormError] = useState<FormErrorKind>()

  const [resetKey, setResetKey] = useState(0)

  const { isSubmitting, isSubmitted, isDirty } = formState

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

  const holdForUploads = (values: Values) => {
    const uploadingNames = findUploadingFields(fieldNames, values, isUploadRunning)

    for (const name of uploadingNames) {
      setError(name, { message: UPLOADING_ERROR_CODE })
    }

    return uploadingNames.length > 0
  }

  const submitValues = async (values: Values) => {
    if (isSubmittingRef.current || holdForUploads(values)) return

    isSubmittingRef.current = true

    rememberFocus()

    setFormError(undefined)

    try {
      const isSent = await send(values)

      if (isSent) {
        if (isResetOnSuccess) {
          reset(defaultValues)
          setResetKey((key) => key + 1)
        }

        await onSuccess?.(values)
      }
    } finally {
      isSubmittingRef.current = false
    }
  }

  const submit = (event?: BaseSyntheticEvent) => {
    void handleSubmit(submitValues)(event)
  }

  return {
    register,
    control,
    getFieldError,
    formError,
    isSubmitting,
    isDirty,
    resetKey,
    submit,
  }
}
