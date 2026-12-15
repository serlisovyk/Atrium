import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@shared/config'

export function PrivacyLink() {
  const { t } = useTranslation()

  return <Link to={ROUTES.PRIVACY}>{t('privacy.link')}</Link>
}
