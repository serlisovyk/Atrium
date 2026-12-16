import type { CommandTarget } from '@features/commands'

export interface StepViewInput {
  targets: readonly CommandTarget[]
  term: string
  isPending: boolean
}
