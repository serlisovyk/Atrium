import type { CreateWorkspaceRequest, UpdateWorkspaceRequest } from '@atrium/shared'
import type { InviteTerms } from './demo.types'

export const STUDIO_KEY = 'zerno'

export const STUDIO_DRAFT: CreateWorkspaceRequest = {
  name: 'Зерно (чернетка, Демо)',
  slug: 'demo-zerno-draft',
}

export const STUDIO_FINAL: UpdateWorkspaceRequest = {
  name: 'Студія «Зерно» (Демо)',
  slug: 'demo-zerno',
}

export const STUDIO_MULTI_USE_KEYS = [
  'andrii',
  'sofiia',
  'bohdan',
  'emma',
  'yurii',
  'kateryna',
] as const

export const DIPLOMA_KEY = 'diploma'

export const DIPLOMA: CreateWorkspaceRequest = {
  name: 'Дипломна робота (Демо)',
  slug: 'demo-diploma',
}

export const DIPLOMA_MEMBER_KEYS = [
  'olena',
  'andrii',
  'kateryna',
  'oleksii',
  'lubov',
  'long-name',
  'boris',
  'colleague-1',
  'colleague-2',
] as const

export const SINGLE_USE: InviteTerms = { expiresInDays: 7, maxUses: 1 }

export const MULTI_USE: InviteTerms = { expiresInDays: 30, maxUses: null }

export const SHORT_LIVED: InviteTerms = { expiresInDays: 1, maxUses: 1 }

export const EXPIRED_INVITE_SHIFT_DAYS = 9
