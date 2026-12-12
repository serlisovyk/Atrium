import type { VelocitySprint } from '@atrium/shared'
import { VELOCITY_AVERAGE_SPRINTS } from '../../constants'

export function getVelocityAverage(sprints: readonly VelocitySprint[]) {
  const last = sprints.slice(-VELOCITY_AVERAGE_SPRINTS)

  if (last.length === 0) return null

  const total = last.reduce((sum, { completedPoints }) => sum + completedPoints, 0)

  return Math.round((total / last.length) * 10) / 10
}
