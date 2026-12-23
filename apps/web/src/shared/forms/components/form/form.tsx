import { useState, type SyntheticEvent, type KeyboardEvent } from 'react'
import type { FieldValues } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { parseApiError } from '@shared/api'
import { dropStalePlaceholders, RunningUploadsContext } from '@shared/picture-insert'
import { FormError } from '../form-error'
import { FormField } from '../form-field'
import { FormFieldChip } from '../form-field-chip'
import { FormFieldVisibility } from '../form-field-visibility'
import { useFormController, useTranslateFieldError } from '../../hooks'
import { SubmitButton } from '../submit-button'
import type { FormProps } from '../../types'
import { isSendShortcut } from '../../utils'
import styles from './form.module.css'

export function Form<Values extends FieldValues>(props: FormProps<Values>) {
  const {
    schema,
    defaultValues,
    initialValues,
    fields,
    submitLabel,
    onSubmit,
    onChange,
    onSuccess,
    isResetOnSuccess,
    isSubmitDisabledUntilDirty = false,
  } = props

  const { t } = useTranslation()

  const translateFieldError = useTranslateFieldError()

  const [runningUploads] = useState(() => new Set<string>())

  const isUploadRunning = (key: string) => runningUploads.has(key)

  const {
    register,
    control,
    getFieldError,
    formError,
    isSubmitting,
    isDirty,
    resetKey,
    submit,
  } = useFormController({
    schema,
    defaultValues,
    initialValues,
    fields,
    parseError: parseApiError,
    onSubmit,
    onChange,
    onSuccess,
    isResetOnSuccess,
    isUploadRunning,
  })

  const chipFields = fields.filter(({ variant }) => variant === 'chip')

  const plainFields = fields.filter(({ variant }) => variant !== 'chip')

  const renderField = (field: (typeof fields)[number]) => {
    const element = (
      <FormField
        key={field.name}
        field={field}
        registration={register(field.name)}
        control={control}
        error={getFieldError(field.name)}
      />
    )

    if (!field.visibleWhen) return element

    return (
      <FormFieldVisibility
        key={field.name}
        condition={field.visibleWhen}
        control={control}
      >
        {element}
      </FormFieldVisibility>
    )
  }

  const isReadOnly =
    fields.length > 0 && fields.every(({ isDisabled }) => isDisabled)

  const isSubmitHeld = isSubmitDisabledUntilDirty && !isDirty

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    dropStalePlaceholders(event.currentTarget, isUploadRunning)
    submit(event)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (isSendShortcut(event)) handleSubmit(event)
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
    >
      <RunningUploadsContext key={resetKey} value={runningUploads}>
        {plainFields.map((field) => renderField(field))}
        {chipFields.length > 0 && (
          <div className={styles.chips}>
            {chipFields.map((field) => (
              <FormFieldChip
                key={field.name}
                field={field}
                control={control}
                hasError={getFieldError(field.name) !== undefined}
              >
                {renderField({ ...field, variant: undefined })}
              </FormFieldChip>
            ))}
          </div>
        )}
      </RunningUploadsContext>
      {chipFields.map(({ name, label }) => {
        const message = translateFieldError(getFieldError(name))

        if (!message) return

        return (
          <p key={name} role="alert" className={styles.chipError}>
            {t(label)}: {message}
          </p>
        )
      })}
      {formError && <FormError kind={formError} />}
      {!isReadOnly && (
        <SubmitButton
          label={t(submitLabel)}
          isPending={isSubmitting}
          isDisabled={isSubmitHeld}
        />
      )}
    </form>
  )
}
