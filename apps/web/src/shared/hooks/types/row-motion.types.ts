export type RowMotion = 'enter' | 'new'

export interface RowMotionOptions {
  ids: readonly string[] | undefined
  scope?: string
}

export interface RowMotionState {
  scope: string
  knownIds: ReadonlySet<string> | null
  isStaggered: boolean
  isRebasing: boolean
}
