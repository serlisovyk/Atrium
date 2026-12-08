export function formatDueDate(dueDate: string, language: string) {
  const formatter = new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeZone: 'UTC',
  })

  return formatter.format(new Date(dueDate))
}
