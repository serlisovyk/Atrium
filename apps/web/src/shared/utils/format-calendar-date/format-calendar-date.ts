import { CALENDAR_DATE_FORMAT } from '../../constants'

export function formatCalendarDate(date: string, language: string) {
  const formatter = new Intl.DateTimeFormat(language, CALENDAR_DATE_FORMAT)

  return formatter.format(new Date(date))
}
