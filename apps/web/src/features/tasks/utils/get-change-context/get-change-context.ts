import type { ChangeContext } from '../../types'

export function getChangeContext(
  before: string | number | null,
  after: string | number | null,
): ChangeContext {
  if (before === null) return 'set'

  if (after === null) return 'cleared'

  return 'changed'
}
