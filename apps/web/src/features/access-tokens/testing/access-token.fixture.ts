import { ACCESS_TOKEN_SCOPE, type AccessToken } from '@atrium/shared'

export const ACCESS_TOKEN_FIXTURE: AccessToken = {
  id: '0195d6c0-0000-7000-8000-0000000000a1',
  name: 'Claude Desktop',
  prefix: 'atr_ab12',
  scopes: [ACCESS_TOKEN_SCOPE.TASKS_READ, ACCESS_TOKEN_SCOPE.TASKS_WRITE],
  expiresAt: null,
  lastUsedAt: null,
  revokedAt: null,
  createdAt: '2026-12-20T09:00:00.000Z',
}

export const REVOKED_ACCESS_TOKEN_FIXTURE: AccessToken = {
  id: '0195d6c0-0000-7000-8000-0000000000a2',
  name: 'Old laptop',
  prefix: 'atr_cd34',
  scopes: [ACCESS_TOKEN_SCOPE.PROJECTS_READ],
  expiresAt: null,
  lastUsedAt: '2026-12-10T12:30:00.000Z',
  revokedAt: '2026-12-11T08:00:00.000Z',
  createdAt: '2026-12-01T09:00:00.000Z',
}

export const SECRET_TOKEN = 'atr_ab12cd34ef56gh78ij90kl12mn34op56'
