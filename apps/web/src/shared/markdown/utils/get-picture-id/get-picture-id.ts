import { FILE_REFERENCE_PATTERN, fileLinksRequestSchema } from '@atrium/shared'

export function getPictureId(address: string) {
  const [match] = address.matchAll(FILE_REFERENCE_PATTERN)

  if (match?.[0] !== address) return null

  const id = match[1]?.toLowerCase()
  const result = fileLinksRequestSchema.shape.ids.element.safeParse(id)

  if (!result.success) return null

  return result.data
}
