export const FORM_ERROR_KIND = {
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  GENERAL: 'GENERAL',
} as const

export const LOGIN_FIELDS = ['email', 'password'] as const

export const REGISTER_FIELDS = ['name', 'email', 'password'] as const

export const LOGIN_DEFAULT_VALUES = { email: '', password: '' }

export const REGISTER_DEFAULT_VALUES = { name: '', email: '', password: '' }

export const REDIRECT_ORIGIN = 'http://redirect.invalid'
