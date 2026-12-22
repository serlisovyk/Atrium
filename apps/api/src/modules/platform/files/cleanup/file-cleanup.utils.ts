import { FILE_STATUS } from '@atrium/shared'
import { toPermanentKey } from '../files.utils'
import type { FileRow } from '../files.types'

export function toObjectKeys(file: FileRow): string[] {
  if (file.status === FILE_STATUS.READY) return [file.key]

  return [file.key, toPermanentKey(file)]
}
