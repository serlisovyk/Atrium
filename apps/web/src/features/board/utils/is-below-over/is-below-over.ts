import type { ClientRect } from '@dnd-kit/core'

export function isBelowOver(dragged: ClientRect | null, over: ClientRect) {
  return dragged !== null && dragged.top > over.top + over.height
}
