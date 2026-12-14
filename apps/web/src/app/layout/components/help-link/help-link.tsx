import { CircleHelp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH } from '@atrium/ui'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'
import styles from './help-link.module.css'

export function HelpLink() {
  const { t } = useTranslation()

  return (
    <ButtonLink to={ROUTES.HELP} variant="ghost" aria-label={t('help.link')}>
      <CircleHelp
        className={styles.icon}
        strokeWidth={ICON_STROKE_WIDTH}
        aria-hidden="true"
      />
      <span className={styles.label}>{t('help.link')}</span>
    </ButtonLink>
  )
}
