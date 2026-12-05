import type { PropsWithChildren, SubmitEventHandler } from 'react'
import type { FormErrorKind } from './form-error-kind.types'

export interface AuthFormProps extends PropsWithChildren {
  submitLabel: string
  isPending: boolean
  formError?: FormErrorKind
  onSubmit: SubmitEventHandler<HTMLFormElement>
}
