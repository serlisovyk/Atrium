import type { CommandTargetSubject } from './command-target-subject.types'

export interface CommandTarget {
  id: string
  kind: CommandTargetSubject
  code?: string
  name: string
  isArchived: boolean
  iconUrl: string | null
}
