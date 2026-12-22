import { ROUTES } from '@shared/config'
import { REDIRECT_ORIGIN } from '../../constants'

export function resolveRedirect(value: unknown) {
  if (typeof value !== 'string') return ROUTES.HOME

  if (!value.startsWith('/')) return ROUTES.HOME

  const { origin, pathname, search, hash } = new URL(value, REDIRECT_ORIGIN)

  if (origin !== REDIRECT_ORIGIN || pathname.startsWith('//')) return ROUTES.HOME

  return `${pathname}${search}${hash}`
}
