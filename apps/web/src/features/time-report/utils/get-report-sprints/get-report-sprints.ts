import { SPRINT_STATE, type Sprint } from '@atrium/shared'

export function getReportSprints(sprints: readonly Sprint[]) {
  const started = sprints.filter(({ state }) => state !== SPRINT_STATE.PLANNED)

  return started.toSorted((first, second) => second.number - first.number)
}
