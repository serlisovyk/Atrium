import { CircleHelp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ICON_STROKE_WIDTH, Tooltip } from '@atrium/ui'
import { ButtonLink } from '@shared/components/button-link'
import { ROUTES } from '@shared/config'
import styles from './help-link.module.css'

export function HelpLink() {
  const { t } = useTranslation()

  const label = t('help.link')

  return (
    <Tooltip label={label} placement="bottom">
      <ButtonLink to={ROUTES.HELP} variant="ghost" aria-label={label}>
        <CircleHelp
          className={styles.icon}
          strokeWidth={ICON_STROKE_WIDTH}
          aria-hidden="true"
        />
        <span className={styles.label}>{label}</span>
      </ButtonLink>
    </Tooltip>
  )
}
