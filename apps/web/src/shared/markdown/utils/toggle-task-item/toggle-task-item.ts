import { TASK_ITEM_MARKER } from '../../constants'

export function toggleTaskItem(source: string, offset: number) {
  TASK_ITEM_MARKER.lastIndex = offset

  const match = TASK_ITEM_MARKER.exec(source)
  const range = match?.indices?.[1]

  if (!match || !range) return source

  const [stateIndex] = range

  const nextState = match[1] === ' ' ? 'x' : ' '

  return `${source.slice(0, stateIndex)}${nextState}${source.slice(stateIndex + 1)}`
}
