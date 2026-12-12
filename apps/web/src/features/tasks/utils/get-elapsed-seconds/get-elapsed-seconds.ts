import { MILLISECONDS_PER_SECOND } from '../../constants'

export function getElapsedSeconds(startedAt: string) {
  return Math.floor((Date.now() - Date.parse(startedAt)) / MILLISECONDS_PER_SECOND)
}
