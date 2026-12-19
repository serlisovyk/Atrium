import type { z } from 'zod'
import type { systemHelloResponseSchema } from './system.schema'

export type SystemHelloResponse = z.infer<typeof systemHelloResponseSchema>
