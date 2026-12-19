import { useTranslation } from 'react-i18next'
import { Button, Spinner } from '@atrium/ui'
import type { ShowMoreButtonProps } from '../types'

export function ShowMoreButton({ isLoading, onClick }: ShowMoreButtonProps) {
  const { t } = useTranslation()

  return (
    <Button variant="secondary" disabled={isLoading} onClick={onClick}>
      {isLoading && <Spinner label={t('forms.pending')} />}
      {t('common.showMore')}
    </Button>
  )
}
