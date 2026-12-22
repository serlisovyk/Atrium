import type { SaveTaskFieldResult, TaskFieldHeldValue } from '../../types'

export function settleHeldValue(
  held: TaskFieldHeldValue,
  sent: string,
  result: SaveTaskFieldResult,
): TaskFieldHeldValue | null {
  const { isSaved, updatedAt = held.updatedAt } = result

  if (held.sent !== sent) return held

  if (held.current === sent && isSaved) return null

  if (isSaved) return { ...held, original: sent.trim(), updatedAt, sent: null }

  if (held.current === sent) return null

  return { ...held, sent: null }
}
