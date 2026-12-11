import { TASK_POINTS } from '@atrium/shared'

export function parsePoints(value: string) {
  const points = TASK_POINTS.find((candidate) => String(candidate) === value)

  if (points === undefined) return null

  return points
}
