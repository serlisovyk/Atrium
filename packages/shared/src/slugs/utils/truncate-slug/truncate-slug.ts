import { TRAILING_HYPHEN_PATTERN } from '@/slugs/constants'

export function truncateSlug(slug: string, maxLength: number): string {
  return slug.slice(0, maxLength).replace(TRAILING_HYPHEN_PATTERN, '')
}
