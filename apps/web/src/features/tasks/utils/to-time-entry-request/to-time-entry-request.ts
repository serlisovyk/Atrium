import type { CreateTimeEntryRequest } from '@atrium/shared'
import type { TimeEntryFormValues } from '../../types'
import { parseDuration } from '../parse-duration'

export function toTimeEntryRequest(
  values: TimeEntryFormValues,
): CreateTimeEntryRequest {
  const { duration, date, note } = values

  const parsed = parseDuration(duration)

  if (!parsed.isValid) throw new Error('The duration was not validated')

  const { minutes } = parsed

  return { date, minutes, note }
}
