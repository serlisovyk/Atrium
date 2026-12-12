import { parseIsoDate } from '../parse-iso-date'

export function formatDate(
  value: string,
  locale: string,
  options: Intl.DateTimeFormatOptions,
) {
  const date = parseIsoDate(value)

  if (!date) return ''

  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(
    date,
  )
}
