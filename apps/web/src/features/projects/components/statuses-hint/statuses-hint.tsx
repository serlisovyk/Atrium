import type { FormFieldHintComponentProps } from '@shared/forms'
import { DEFAULT_STATUSES_VALUE } from '../../constants'
import { DefaultStatusesHint } from '../default-statuses-hint'
import { ProjectStatusesHint } from '../project-statuses-hint'

export function StatusesHint({ value }: FormFieldHintComponentProps) {
  if (value === DEFAULT_STATUSES_VALUE) return <DefaultStatusesHint />

  return <ProjectStatusesHint projectKey={value} />
}
