export const EMAIL_TAKEN_MESSAGE = 'Email is already taken'

export const ADMIN_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  createdAt: true,
  bannedAt: true,
  banReason: true,
} as const

export const USER_SUMMARY_SELECT = {
  id: true,
  email: true,
  name: true,
} as const

export const USER_ID_SELECT = { id: true } as const

export const PUBLIC_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  language: true,
  theme: true,
  textSize: true,
  highContrast: true,
  underlineLinks: true,
  reduceMotion: true,
} as const

export const USER_PASSWORD_HASH_SELECT = { passwordHash: true } as const

export const USER_CREDENTIALS_SELECT = {
  ...PUBLIC_USER_SELECT,
  passwordHash: true,
  bannedAt: true,
} as const

export const ADMIN_USER_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const
