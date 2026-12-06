import type { FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { parseApiError } from '@shared/api'
import { FormError } from '../form-error'
import { FormField } from '../form-field'
import { useFormController } from '../../hooks'
import { SubmitButton } from '../submit-button'
import type { FormProps } from '../../types'
import styles from './form.module.css'

export function Form<Values extends FieldValues>(props: FormProps<Values>) {
  const { schema, defaultValues, fields, submitLabel, onSubmit, onSuccess } = props

  const { t } = useTranslation()

  const fieldNames = fields.map(({ name }) => name)

  const { register, getFieldError, formError, isSubmitting, submit } =
    useFormController({
      schema,
      defaultValues,
      fieldNames,
      parseError: parseApiError,
      onSubmit,
      onSuccess,
    })

  return (
    <form className={styles.form} noValidate onSubmit={submit}>
      {fields.map((field) => (
        <FormField
          key={field.name}
          field={field}
          registration={register(field.name)}
          error={getFieldError(field.name)}
        />
      ))}
      {formError && <FormError kind={formError} />}
      <SubmitButton label={t(submitLabel)} isPending={isSubmitting} />
    </form>
  )
}
