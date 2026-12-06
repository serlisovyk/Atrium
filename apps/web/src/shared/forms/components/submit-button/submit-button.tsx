import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import type { SubmitButtonProps } from '../../types'

export function SubmitButton({ label, isPending }: SubmitButtonProps) {
  const { t } = useTranslation()

  return (
    <Button type="submit" variant="primary" disabled={isPending}>
      {isPending && <Spinner label={t('forms.pending')} />}
      {label}
    </Button>
  )
}
