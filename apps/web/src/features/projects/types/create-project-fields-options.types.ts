import type { ComponentType } from 'react'
import type { FormFieldHintComponentProps } from '@shared/forms'

export interface CreateProjectFieldsOptions {
  archivedLabel: string
  sameAsProject: (project: string) => string
  hintComponent: ComponentType<FormFieldHintComponentProps>
}
