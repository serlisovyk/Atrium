import { FILE_PURPOSE, FILE_RULES } from '@atrium/shared'
import { EXTENSION_MIME_TYPES } from '../../constants'

export function toDeclaredFile(file: File) {
  const { mimeTypes } = FILE_RULES[FILE_PURPOSE.ATTACHMENT]

  if (mimeTypes.some((mime) => mime === file.type)) return file

  const extension = file.name.split('.').at(-1)?.toLowerCase() ?? ''

  const type = EXTENSION_MIME_TYPES.get(extension)

  if (!type) return file

  return new File([file], file.name, { type })
}
