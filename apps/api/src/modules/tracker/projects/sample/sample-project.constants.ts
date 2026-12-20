import type { SampleStatus } from './sample-project.types'

const SAMPLE_KEY_BASE = 'DEMO'

const LETTER_COUNT = 26

const FIRST_LETTER_CODE = 'A'.charCodeAt(0)

export const SAMPLE_KEYS: readonly string[] = [
  SAMPLE_KEY_BASE,
  ...Array.from(
    { length: LETTER_COUNT },
    (_, index) =>
      `${SAMPLE_KEY_BASE}${String.fromCharCode(FIRST_LETTER_CODE + index)}`,
  ),
]

export const SAMPLE_KEYS_EXHAUSTED_MESSAGE = `The workspace already has all ${SAMPLE_KEYS.length} sample projects`

export const SAMPLE_STATUS_INDEX = {
  backlog: 0,
  todo: 1,
  doing: 2,
  review: 3,
  done: 4,
  canceled: 5,
} as const

export const SAMPLE_OPEN_STATUS: SampleStatus = 'todo'

export const CLOSED_SAMPLE_STATUSES: readonly SampleStatus[] = ['done', 'canceled']

export const DATE_ONLY_LENGTH = 10
