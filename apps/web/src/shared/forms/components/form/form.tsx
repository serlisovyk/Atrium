import type { KeyboardEvent } from 'react'
import type { FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { parseApiError } from '@shared/api'
import { FormError } from '../form-error'
import { FormField } from '../form-field'
import { useFormController } from '../../hooks'
import { SubmitButton } from '../submit-button'
import type { FormProps } from '../../types'
import { isSendShortcut } from '../../utils'
import styles from './form.module.css'

export function Form<Values extends FieldValues>(props: FormProps<Values>) {
  const {
    schema,
    defaultValues,
    fields,
    submitLabel,
    onSubmit,
    onSuccess,
    isResetOnSuccess,
  } = props

  const { t } = useTranslation()

  const { register, control, getFieldError, formError, isSubmitting, submit } =
    useFormController({
      schema,
      defaultValues,
      fields,
      parseError: parseApiError,
      onSubmit,
      onSuccess,
      isResetOnSuccess,
    })

  const isReadOnly =
    fields.length > 0 && fields.every(({ isDisabled }) => isDisabled)

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (isSendShortcut(event)) submit(event)
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={submit}
      onKeyDown={handleKeyDown}
    >
      {fields.map((field) => (
        <FormField
          key={field.name}
          field={field}
          registration={register(field.name)}
          control={control}
          error={getFieldError(field.name)}
        />
      ))}
      {formError && <FormError kind={formError} />}
      {!isReadOnly && (
        <SubmitButton label={t(submitLabel)} isPending={isSubmitting} />
      )}
    </form>
  )
}
