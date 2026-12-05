import { SLUG_MAX_LENGTH, SLUG_MIN_LENGTH, type Workspace } from '@atrium/shared'
import {
  APOSTROPHE_PATTERN,
  DEFAULT_SLUG,
  EDGE_HYPHEN_PATTERN,
  FIRST_SLUG_ATTEMPT,
  NON_SLUG_CHARACTER_PATTERN,
  TRAILING_HYPHEN_PATTERN,
  TRANSLITERATION,
  WORD_CHARACTER_PATTERN,
  WORD_START_TRANSLITERATION,
  ZGH_LETTER,
  ZGH_PREVIOUS_LETTER,
  ZGH_TRANSLITERATION,
} from './workspaces.constants'
import type { WorkspaceRow } from './workspaces.types'

function transliterateLetter(
  letter: string,
  previousLetter: string | undefined,
): string {
  const isWordStart = !previousLetter || !WORD_CHARACTER_PATTERN.test(previousLetter)

  const wordStartForm = WORD_START_TRANSLITERATION[letter]

  if (isWordStart && wordStartForm) return wordStartForm

  const isZgh = letter === ZGH_LETTER && previousLetter === ZGH_PREVIOUS_LETTER

  if (isZgh) return ZGH_TRANSLITERATION

  const innerForm = TRANSLITERATION[letter]

  return innerForm ?? letter
}

function transliterate(text: string): string {
  const letters = Array.from(text.toLowerCase().replace(APOSTROPHE_PATTERN, ''))

  return letters
    .map((letter, index) => transliterateLetter(letter, letters[index - 1]))
    .join('')
}

function cutSlug(slug: string, maxLength: number): string {
  return slug.slice(0, maxLength).replace(TRAILING_HYPHEN_PATTERN, '')
}

export function toSlugBase(name: string): string {
  const slug = transliterate(name)
    .replace(NON_SLUG_CHARACTER_PATTERN, '-')
    .replace(EDGE_HYPHEN_PATTERN, '')

  const baseSlug = cutSlug(slug, SLUG_MAX_LENGTH)

  if (baseSlug.length < SLUG_MIN_LENGTH) return DEFAULT_SLUG

  return baseSlug
}

export function toSlugCandidate(baseSlug: string, attempt: number): string {
  if (attempt === FIRST_SLUG_ATTEMPT) return baseSlug

  const suffix = `-${attempt}`

  return `${cutSlug(baseSlug, SLUG_MAX_LENGTH - suffix.length)}${suffix}`
}

export function toWorkspace(
  { createdAt, ...workspace }: WorkspaceRow,
  role: Workspace['role'],
): Workspace {
  return { ...workspace, role, createdAt: createdAt.toISOString() }
}
