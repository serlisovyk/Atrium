import { FormError } from '../form-error'
import { SubmitButton } from '../submit-button'
import type { AuthFormProps } from '../types'
import styles from './auth-form.module.css'

export function AuthForm(props: AuthFormProps) {
  const { submitLabel, isPending, formError, onSubmit, children } = props

  return (
    <form className={styles.form} noValidate onSubmit={onSubmit}>
      {children}
      {formError && <FormError kind={formError} />}
      <SubmitButton label={submitLabel} isPending={isPending} />
    </form>
  )
}
