import type { CreateAxiosDefaults } from 'axios'

export const API_CONFIG: CreateAxiosDefaults = {
  baseURL: '/api/v1',
  withCredentials: true,
  adapter: 'fetch',
}

export const BEARER_PREFIX = 'Bearer'

export const REFRESH_URL = '/auth/refresh'

export const REFRESH_LOCK_NAME = 'atrium-refresh'
