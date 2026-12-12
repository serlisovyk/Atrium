import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ROUTES } from '@shared/config'
import { useProjectSettingsMenu } from '../../hooks'
import styles from './project-settings-links.module.css'

export function ProjectSettingsLinks() {
  const { t } = useTranslation()

  const { slug, key, sections, currentId } = useProjectSettingsMenu()

  return (
    <nav aria-label={t('projects.settings.menuLabel')}>
      <ul className={styles.list}>
        {sections.map(({ id, labelKey }) => (
          <li key={id}>
            <Link
              to={ROUTES.PROJECT_SETTINGS}
              params={{ slug, key, section: id }}
              className={styles.link}
              aria-current={id === currentId ? 'page' : undefined}
            >
              {t(labelKey)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
