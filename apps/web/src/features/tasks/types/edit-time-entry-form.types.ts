import type { TimeEntry } from '@atrium/shared'
import type { TimeEntryFormProps } from './time-entry-form.types'

export interface EditTimeEntryFormProps extends TimeEntryFormProps {
  entry: TimeEntry
  onClose: () => void
}
