import type { DateFieldLabels, DateQuickAction } from './date-field.types'

export interface DateFieldQuickActionsProps {
  labels: DateFieldLabels
  onAction: (action: DateQuickAction) => void
  onClear: () => void
}
