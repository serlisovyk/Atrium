import type { CreateAxiosDefaults } from 'axios'
import { TAB_ID_HEADER } from '@atrium/shared'
import { createTabId } from '../utils'

export const TAB_ID = createTabId()

export const API_CONFIG: CreateAxiosDefaults = {
  baseURL: '/api/v1',
  withCredentials: true,
  adapter: 'fetch',
  headers: { [TAB_ID_HEADER]: TAB_ID },
}

export const BEARER_PREFIX = 'Bearer'
