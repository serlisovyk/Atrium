import type { MentionCandidate } from '@shared/mentions'

export const MENTION_ACTIVE_SELECTOR = '[data-active="true"]'

export const MENTION_TRIGGER_KEYS = ['Enter', 'Tab']

export const MENTION_END_OFFSET = 8

export const NO_MENTION_CANDIDATES: readonly MentionCandidate[] = []
