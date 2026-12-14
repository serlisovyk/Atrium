import { useTranslation } from 'react-i18next'
import { Spinner } from '@atrium/ui'
import { ShowcaseExample } from '../showcase-example'

export function SpinnerSection() {
  const { t } = useTranslation()

  return (
    <ShowcaseExample title="Default">
      <Spinner label={t('members.loading')} />
    </ShowcaseExample>
  )
}
