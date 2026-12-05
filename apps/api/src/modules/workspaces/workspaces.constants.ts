export const DEFAULT_SLUG = 'workspace'

export const FIRST_SLUG_ATTEMPT = 1

export const MAX_SLUG_ATTEMPTS = 100

export const SLUG_TAKEN_MESSAGE = 'Slug is already taken'

export const WORKSPACE_SELECT = {
  id: true,
  name: true,
  slug: true,
  createdAt: true,
} as const

export const APOSTROPHE_PATTERN = /['’ʼ`]/g

export const WORD_CHARACTER_PATTERN = /[\p{L}\p{N}]/u

export const NON_SLUG_CHARACTER_PATTERN = /[^a-z0-9]+/g

export const EDGE_HYPHEN_PATTERN = /^-+|-+$/g

export const TRAILING_HYPHEN_PATTERN = /-+$/

export const TRANSLITERATION: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'h',
  ґ: 'g',
  д: 'd',
  е: 'e',
  є: 'ie',
  ж: 'zh',
  з: 'z',
  и: 'y',
  і: 'i',
  ї: 'i',
  й: 'i',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ь: '',
  ю: 'iu',
  я: 'ia',
  ы: 'y',
  э: 'e',
  ъ: '',
  ё: 'io',
}

export const WORD_START_TRANSLITERATION: Record<string, string> = {
  є: 'ye',
  ї: 'yi',
  й: 'y',
  ю: 'yu',
  я: 'ya',
  ё: 'yo',
}

export const ZGH_PREVIOUS_LETTER = 'з'

export const ZGH_LETTER = 'г'

export const ZGH_TRANSLITERATION = 'gh'
