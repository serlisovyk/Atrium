import type { ComponentType } from 'react'
import type { ProjectSettingsSectionId } from '@features/projects'

export type ProjectSettingsSectionComponents = Record<
  ProjectSettingsSectionId,
  ComponentType
>
