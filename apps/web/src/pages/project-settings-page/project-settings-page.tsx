import { useTranslation } from 'react-i18next'
import {
  ProjectSettingsMenu,
  ProjectSubpageHeader,
  useProjectSettingsSection,
} from '@features/projects'
import { WorkspaceEditorGuard } from '@features/workspaces'
import { PROJECT_SETTINGS_SECTION_COMPONENTS } from './constants'
import styles from './project-settings-page.module.css'

export function ProjectSettingsPage() {
  const { t } = useTranslation()

  const { id } = useProjectSettingsSection()

  const Section = PROJECT_SETTINGS_SECTION_COMPONENTS[id]

  return (
    <WorkspaceEditorGuard>
      <div className={styles.page} data-content-width="narrow">
        <ProjectSubpageHeader title={t('projects.settings.title')} />
        <div className={styles.layout}>
          <ProjectSettingsMenu />
          <Section />
        </div>
      </div>
    </WorkspaceEditorGuard>
  )
}
