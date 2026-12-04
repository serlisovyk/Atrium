import type { z } from 'zod'
import type { envSchema } from './env.schema'

export type AppEnv = z.infer<typeof envSchema>
