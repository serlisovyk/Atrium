export type ProjectSettingsSectionId =
  'general' | 'statuses' | 'labels' | 'templates' | 'sprints' | 'access' | 'danger'

export type ProjectSettingsLabelKey =
  | 'projects.update.title'
  | 'statuses.title'
  | 'labels.title'
  | 'taskTemplates.title'
  | 'projects.sprintsSection.title'
  | 'projects.guests.title'
  | 'projects.archiveSection.title'

export interface ProjectSettingsSection {
  id: ProjectSettingsSectionId
  labelKey: ProjectSettingsLabelKey
  isManagerOnly: boolean
}
