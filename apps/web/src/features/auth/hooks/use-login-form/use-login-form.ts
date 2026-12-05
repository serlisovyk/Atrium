import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { useState, type SubmitEvent } from 'react'
import { useForm } from 'react-hook-form'
import { loginRequestSchema, type LoginRequest } from '@atrium/shared'
import { ZOD_RESOLVER_OPTIONS } from '@shared/forms'
import { LOGIN_DEFAULT_VALUES, LOGIN_FIELDS } from '../../constants'
import type { FormErrorKind } from '../../types'
import { resolveFormError, resolveRedirect } from '../../utils'
import { useLoginMutation } from '../use-login-mutation'

export function useLoginForm() {
  const navigate = useNavigate()
  const { redirect } = useSearch({ strict: false })

  const { mutateAsync, isPending } = useLoginMutation()

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginRequestSchema, ZOD_RESOLVER_OPTIONS),
    defaultValues: LOGIN_DEFAULT_VALUES,
  })

  const [formError, setFormError] = useState<FormErrorKind>()

  const submitValues = async (values: LoginRequest) => {
    if (isPending) return

    setFormError(undefined)

    try {
      await mutateAsync(values)
    } catch (error) {
      setFormError(resolveFormError(error, setError, LOGIN_FIELDS))

      return
    }

    await navigate({ href: resolveRedirect(redirect), replace: true })
  }

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    void handleSubmit(submitValues)(event)
  }

  return { register, errors, formError, isPending, submit }
}
