import {
  INVITE_DEFAULT_EXPIRY_DAYS,
  INVITE_EXPIRY_DAYS,
  INVITE_SINGLE_USE,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { FormFieldOption } from '@shared/forms'
import type { InviteFormValues } from '../types'

export const INVITES_FIRST_PAGE = 1

export const UNLIMITED_USES = 'unlimited'

export const INVITE_DEFAULT_VALUES: InviteFormValues = {
  role: WORKSPACE_ROLE.MEMBER,
  expiresInDays: String(INVITE_DEFAULT_EXPIRY_DAYS),
  maxUses: String(INVITE_SINGLE_USE),
}

export const EXPIRY_OPTIONS = INVITE_EXPIRY_DAYS.map<FormFieldOption>((days) => ({
  value: String(days),
  label: `invites.options.expiresInDays.${days}`,
}))

export const MAX_USES_OPTIONS: readonly FormFieldOption[] = [
  { value: String(INVITE_SINGLE_USE), label: 'invites.options.maxUses.single' },
  { value: UNLIMITED_USES, label: 'invites.options.maxUses.unlimited' },
]
