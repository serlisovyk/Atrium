import { ProjectLabelsSection } from '@features/labels'
import {
  ProjectArchiveSection,
  ProjectDetailsSection,
  ProjectGuestsSection,
  ProjectSettingsHeader,
  ProjectSprintsSection,
} from '@features/projects'
import { ProjectStatusesSection } from '@features/statuses'
import { ProjectTaskTemplatesSection } from '@features/task-templates'
import { WorkspaceEditorGuard, WorkspaceManagerOnly } from '@features/workspaces'
import styles from './project-settings-page.module.css'

export function ProjectSettingsPage() {
  return (
    <WorkspaceEditorGuard>
      <div className={styles.page} data-content-width="narrow">
        <ProjectSettingsHeader />
        <WorkspaceManagerOnly>
          <ProjectDetailsSection />
          <ProjectStatusesSection />
        </WorkspaceManagerOnly>
        <ProjectLabelsSection />
        <WorkspaceManagerOnly>
          <ProjectTaskTemplatesSection />
          <ProjectSprintsSection />
          <ProjectGuestsSection />
          <ProjectArchiveSection />
        </WorkspaceManagerOnly>
      </div>
    </WorkspaceEditorGuard>
  )
}
