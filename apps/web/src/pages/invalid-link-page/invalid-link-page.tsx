import { useTranslation } from 'react-i18next'
import { AuthCard } from '@features/auth'
import { ROUTES } from '@shared/config'
import type { InvalidLinkPageProps } from '../types'
import styles from './invalid-link-page.module.css'

export function InvalidLinkPage({ hasLoginLink = false }: InvalidLinkPageProps) {
  const { t } = useTranslation()

  const text = <p className={styles.text}>{t('invalidLink.text')}</p>

  if (!hasLoginLink) {
    return <AuthCard title={t('invalidLink.title')}>{text}</AuthCard>
  }

  return (
    <AuthCard
      title={t('invalidLink.title')}
      footerText={t('auth.rememberedPassword')}
      footerLinkLabel={t('auth.register.toLogin')}
      footerLinkTo={ROUTES.LOGIN}
    >
      {text}
    </AuthCard>
  )
}
