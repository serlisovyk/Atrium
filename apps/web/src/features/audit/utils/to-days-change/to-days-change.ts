import type { AuditDayField, AuditSearchDays } from '../../types'

export function toDaysChange(
  days: AuditSearchDays,
  field: AuditDayField,
  value: string,
): AuditSearchDays {
  const day = value || undefined

  const from = field === 'from' ? day : days.from

  const to = field === 'to' ? day : days.to

  if (!from || !to || from <= to) return { from, to }

  if (field === 'from') return { from, to: from }

  return { from: to, to }
}
