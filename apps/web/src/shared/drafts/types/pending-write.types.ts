import type { DraftBase } from './draft-base.types'

export interface PendingWrite {
  timer: ReturnType<typeof setTimeout>
  text: string
  base: DraftBase | undefined
}
