import { useTranslation } from 'react-i18next'
import type { InviteDetailsProps } from '../../types'
import styles from './invite-details.module.css'

export function InviteDetails({ invite }: InviteDetailsProps) {
  const { t } = useTranslation()

  const { workspaceName, role } = invite

  return (
    <div className={styles.details}>
      <p className={styles.name}>{workspaceName}</p>
      <p className={styles.role}>{t('invite.role', { role: t(`roles.${role}`) })}</p>
    </div>
  )
}
