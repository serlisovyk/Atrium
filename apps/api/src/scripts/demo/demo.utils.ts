import { DEMO_EMAIL_DOMAIN } from './demo.constants'

export function toDemoEmail(localPart: string): string {
  return `${localPart}${DEMO_EMAIL_DOMAIN}`
}

export function toDemoAdminEmail(adminEmail: string | null): string | null {
  if (adminEmail?.endsWith(DEMO_EMAIL_DOMAIN)) return adminEmail

  return null
}

export function withoutUndefined(
  fields: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined),
  )
}
