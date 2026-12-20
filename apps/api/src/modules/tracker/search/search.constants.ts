import type { SearchResponse } from '@atrium/shared'

export const SEARCH_WORDS_MAX = 10

export const SEARCH_WORD_SEPARATOR = /[^\p{L}\p{N}]+/u

export const NO_SEARCH_RESULTS: SearchResponse = {
  tasks: [],
  projects: [],
  comments: [],
}

export const HEADLINE_MATCH_START = '\u0001'

export const HEADLINE_MATCH_END = '\u0002'

export const SEARCH_HEADLINE_OPTIONS = `StartSel=${HEADLINE_MATCH_START}, StopSel=${HEADLINE_MATCH_END}, MaxFragments=1, MinWords=5, MaxWords=15, ShortWord=0`

export const HEADLINE_MATCH_MARKS = `${HEADLINE_MATCH_START}${HEADLINE_MATCH_END}`
