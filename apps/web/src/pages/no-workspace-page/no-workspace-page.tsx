import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { CreateWorkspaceForm } from '@features/workspaces'
import { ROUTES } from '@shared/config'
import styles from './no-workspace-page.module.css'

export function NoWorkspacePage() {
  const { t } = useTranslation()

  return (
    <div className={styles.page}>
      <div className={styles.intro}>
        <h1 className={styles.title}>{t('workspaces.create.title')}</h1>
        <p className={styles.description}>{t('workspaces.create.description')}</p>
      </div>
      <CreateWorkspaceForm />
      <Link to={ROUTES.ACCOUNT} className={styles.account}>
        {t('workspaces.create.accountLink')}
      </Link>
    </div>
  )
}
