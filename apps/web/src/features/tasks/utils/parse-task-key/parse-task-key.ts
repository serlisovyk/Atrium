import { TASK_KEY_SEPARATOR } from '@atrium/shared'

export function parseTaskKey(key: string) {
  const separatorIndex = key.lastIndexOf(TASK_KEY_SEPARATOR)

  return {
    projectKey: key.slice(0, separatorIndex),
    number: Number(key.slice(separatorIndex + TASK_KEY_SEPARATOR.length)),
  }
}
