import { DEFAULT_LANGUAGE, DEFAULT_TEXT_SIZE, DEFAULT_THEME } from '@atrium/shared'
import { defineModels } from './define-models'

export const identityModels = defineModels({
  user: {
    table: 'users',
    unique: [['email'], ['avatarFileId']],
    generate: ['id', 'createdAt', 'updatedAt'],
    defaults: () => ({
      language: DEFAULT_LANGUAGE,
      theme: DEFAULT_THEME,
      textSize: DEFAULT_TEXT_SIZE,
      highContrast: false,
      underlineLinks: false,
      reduceMotion: false,
      bannedAt: null,
      banReason: null,
      lastWorkspaceId: null,
      avatarFileId: null,
    }),
  },
  refreshToken: {
    table: 'refreshTokens',
    unique: [['tokenHash']],
    generate: ['id', 'createdAt'],
    defaults: () => ({ rotatedAt: null }),
  },
  accessToken: {
    table: 'accessTokens',
    unique: [['tokenHash']],
    generate: ['id', 'createdAt'],
    defaults: () => ({ expiresAt: null, lastUsedAt: null, revokedAt: null }),
  },
  oauthAccount: {
    table: 'oauthAccounts',
    unique: [
      ['provider', 'providerUserId'],
      ['userId', 'provider'],
    ],
    generate: ['id', 'createdAt'],
  },
  passwordResetLink: {
    table: 'passwordResetLinks',
    unique: [['tokenHash']],
    generate: ['id', 'createdAt'],
    defaults: () => ({ usedAt: null }),
  },
})
