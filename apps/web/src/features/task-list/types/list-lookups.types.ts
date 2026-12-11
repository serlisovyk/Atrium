import type { Label, Member, Sprint, Status } from '@atrium/shared'

export interface ListLookups {
  statuses: readonly Status[]
  members: readonly Member[]
  labels: readonly Label[]
  sprints: readonly Sprint[]
}
