import { SPRINT_STATE, type Sprint } from '@atrium/shared'
import { SPRINT_NONE } from '../../constants'
import type { TimeReportSearch } from '../../types'
import { getReportSprints } from '../get-report-sprints'

export function resolveTimeReportScope(
  search: TimeReportSearch,
  sprints: readonly Sprint[],
) {
  const { sprint: sprintId, from, to } = search

  const hasPeriod = from !== undefined && to !== undefined

  if (hasPeriod || sprintId === SPRINT_NONE) return null

  const reportSprints = getReportSprints(sprints)

  const chosen = reportSprints.find(({ id }) => id === sprintId)

  if (chosen) return chosen

  const active = reportSprints.find(({ state }) => state === SPRINT_STATE.ACTIVE)

  if (active) return active

  return reportSprints[0] ?? null
}
