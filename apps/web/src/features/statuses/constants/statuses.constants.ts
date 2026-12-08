import type { StatusCategory } from '@atrium/shared'
import type { FormFieldOptionKey } from '@shared/forms'

export const STATUS_CATEGORY_LABELS: Readonly<
  Record<StatusCategory, FormFieldOptionKey>
> = {
  backlog: 'statuses.options.category.backlog',
  unstarted: 'statuses.options.category.unstarted',
  started: 'statuses.options.category.started',
  done: 'statuses.options.category.done',
  canceled: 'statuses.options.category.canceled',
}
