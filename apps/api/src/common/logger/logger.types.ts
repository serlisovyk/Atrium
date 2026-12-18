import type { Writable } from 'node:stream'

export type LogDestination = Writable | null

export interface SerializedRequest {
  method?: string
  url?: string
}

export interface SerializedResponse {
  statusCode?: number
}

export interface LogRedact {
  paths: string[]
  censor: string
}

export interface RequestProps {
  userId?: string
  workspaceId?: string
}
