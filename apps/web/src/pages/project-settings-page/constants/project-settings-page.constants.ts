import { ProjectLabelsSection } from '@features/labels'
import {
  ProjectArchiveSection,
  ProjectDetailsSection,
  ProjectGuestsSection,
  ProjectSprintsSection,
} from '@features/projects'
import { ProjectStatusesSection } from '@features/statuses'
import { ProjectTaskTemplatesSection } from '@features/task-templates'
import type { ProjectSettingsSectionComponents } from '../../types'

export const PROJECT_SETTINGS_SECTION_COMPONENTS: ProjectSettingsSectionComponents =
  {
    general: ProjectDetailsSection,
    statuses: ProjectStatusesSection,
    labels: ProjectLabelsSection,
    templates: ProjectTaskTemplatesSection,
    sprints: ProjectSprintsSection,
    access: ProjectGuestsSection,
    danger: ProjectArchiveSection,
  }
