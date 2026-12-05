export function formatInviteDate(isoDate: string, language: string) {
  return new Intl.DateTimeFormat(language, { dateStyle: 'medium' }).format(
    new Date(isoDate),
  )
}
