import { MILLISECONDS_PER_SECOND, RELATIVE_TIME_UNITS } from '../../constants'

export function formatRelativeTime(
  isoDate: string,
  language: string,
  now = Date.now(),
) {
  const formatter = new Intl.RelativeTimeFormat(language, {
    numeric: 'auto',
    style: 'short',
  })

  const elapsedSeconds = Math.max(
    0,
    (now - Date.parse(isoDate)) / MILLISECONDS_PER_SECOND,
  )

  const match = RELATIVE_TIME_UNITS.find(({ seconds }) => elapsedSeconds >= seconds)

  if (!match) return formatter.format(0, 'second')

  return formatter.format(-Math.trunc(elapsedSeconds / match.seconds), match.unit)
}
