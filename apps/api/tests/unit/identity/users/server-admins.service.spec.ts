import { ConfigService } from '@nestjs/config'
import { describe, expect, test } from 'vitest'
import { ServerAdminsService } from '@modules/identity/users/server-admins.service'
import type { AppEnv } from '@common/config'

function createService(adminEmails: string[]) {
  const configService = new ConfigService<AppEnv, true>({
    auth: { adminEmails },
  })

  return new ServerAdminsService(configService)
}

describe('ServerAdminsService', () => {
  test('knows every email of the list as a server admin', () => {
    const service = createService(['a@example.com', 'b@example.com'])

    expect(service.isServerAdmin('a@example.com')).toBe(true)
    expect(service.isServerAdmin('b@example.com')).toBe(true)
  })

  test('knows no other email', () => {
    const service = createService(['a@example.com'])

    expect(service.isServerAdmin('c@example.com')).toBe(false)
    expect(service.isServerAdmin('')).toBe(false)
  })

  test('has no server admin for an empty list', () => {
    const service = createService([])

    expect(service.isServerAdmin('a@example.com')).toBe(false)
  })
})
