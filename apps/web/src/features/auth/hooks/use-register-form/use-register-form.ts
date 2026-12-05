import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useState, type SubmitEvent } from 'react'
import { useForm } from 'react-hook-form'
import { registerRequestSchema, type RegisterRequest } from '@atrium/shared'
import { ROUTES } from '@shared/config'
import { ZOD_RESOLVER_OPTIONS } from '@shared/forms'
import { REGISTER_DEFAULT_VALUES, REGISTER_FIELDS } from '../../constants'
import type { FormErrorKind } from '../../types'
import { resolveFormError } from '../../utils'
import { useRegisterMutation } from '../use-register-mutation'

export function useRegisterForm() {
  const navigate = useNavigate()

  const { mutateAsync, isPending } = useRegisterMutation()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterRequest>({
    resolver: zodResolver(registerRequestSchema, ZOD_RESOLVER_OPTIONS),
    defaultValues: REGISTER_DEFAULT_VALUES,
  })

  const [formError, setFormError] = useState<FormErrorKind>()

  const submitValues = async (values: RegisterRequest) => {
    if (isPending) return

    setFormError(undefined)

    try {
      await mutateAsync(values)
    } catch (error) {
      setFormError(resolveFormError(error, setError, REGISTER_FIELDS))

      return
    }

    await navigate({ to: ROUTES.HOME, replace: true })
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    void handleSubmit(submitValues)(event)
  }

  return { register, errors, formError, isPending, submit }
}
