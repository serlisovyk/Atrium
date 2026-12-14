import { useTranslation } from 'react-i18next'
import { useSessionQuery } from '@features/auth'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'

export function HelpSessionLink() {
  const { t } = useTranslation()

  const { user, isPending } = useSessionQuery()

  if (isPending) return null

  if (user) return <ButtonLink to={ROUTES.HOME}>{t('help.toApp')}</ButtonLink>

  return <ButtonLink to={ROUTES.LOGIN}>{t('help.signIn')}</ButtonLink>
}
