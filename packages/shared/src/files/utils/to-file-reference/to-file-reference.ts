import { FILE_REFERENCE_SCHEME } from '@/files/constants'

export function toFileReference(fileId: string): string {
  return `${FILE_REFERENCE_SCHEME}${fileId}`
}
