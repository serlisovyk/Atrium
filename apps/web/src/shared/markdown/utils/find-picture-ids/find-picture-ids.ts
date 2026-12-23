import { FILE_REFERENCE_PATTERN } from '@atrium/shared'
import { getPictureId } from '../get-picture-id'

export function findPictureIds(source: string) {
  const ids = new Set<string>()

  for (const [reference] of source.matchAll(FILE_REFERENCE_PATTERN)) {
    const id = getPictureId(reference)

    if (id) {
      ids.add(id)
    }
  }

  return [...ids].sort()
}
