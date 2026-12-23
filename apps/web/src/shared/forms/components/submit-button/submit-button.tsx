import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import type { SubmitButtonProps } from '../../types'

export function SubmitButton(props: SubmitButtonProps) {
  const { label, isPending, isDisabled } = props

  const { t } = useTranslation()

  return (
    <Button type="submit" variant="primary" disabled={isPending || isDisabled}>
      {isPending && <Spinner label={t('forms.pending')} />}
      {label}
    </Button>
  )
}
