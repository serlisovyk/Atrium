export const SEARCH_WORDS_MAX = 10

export const SEARCH_WORD_SEPARATOR = /[^\p{L}\p{N}]+/u

export const SEARCH_MARK_START = '\u0001'

export const SEARCH_MARK_STOP = '\u0002'

export const SEARCH_HEADLINE_OPTIONS = `StartSel=${SEARCH_MARK_START}, StopSel=${SEARCH_MARK_STOP}, MaxFragments=1, MinWords=5, MaxWords=15, ShortWord=0`

export const SEARCH_MARKS = `${SEARCH_MARK_START}${SEARCH_MARK_STOP}`
