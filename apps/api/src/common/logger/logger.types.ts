import type { Writable } from 'node:stream'
import type { z } from 'zod'
import type { loggedRequestUrlSchema } from './logger.schema'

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

export interface LoggedRequestProps {
  userId?: string
  workspaceId?: string
}

export interface LogPaths {
  secretSegments: readonly string[]
  quietPaths: readonly string[]
}

export interface PathRules {
  secretPattern: RegExp
  quietPaths: ReadonlySet<string>
}

export type ParsedRequestUrl = z.infer<typeof loggedRequestUrlSchema>
