import {
  CLOCK_PART_LENGTH,
  MILLISECONDS_PER_SECOND,
  MINUTES_PER_HOUR,
  SECONDS_PER_MINUTE,
} from '../../constants'

function pad(value: number) {
  return String(value).padStart(CLOCK_PART_LENGTH, '0')
}

export function formatElapsed(milliseconds: number) {
  const totalSeconds = Math.max(
    0,
    Math.floor(milliseconds / MILLISECONDS_PER_SECOND),
  )

  const totalMinutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE)

  const seconds = totalSeconds % SECONDS_PER_MINUTE
  const minutes = totalMinutes % MINUTES_PER_HOUR
  const hours = Math.floor(totalMinutes / MINUTES_PER_HOUR)

  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`

  return `${minutes}:${pad(seconds)}`
}
