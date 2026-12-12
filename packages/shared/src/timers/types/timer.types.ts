import type { z } from 'zod'
import type {
  startTimerRequestSchema,
  startTimerResponseSchema,
  stopTimerResponseSchema,
  timerResponseSchema,
  timerSchema,
} from '@/timers/schemas'

export type Timer = z.infer<typeof timerSchema>

export type StartTimerRequest = z.infer<typeof startTimerRequestSchema>

export type TimerResponse = z.infer<typeof timerResponseSchema>

export type StartTimerResponse = z.infer<typeof startTimerResponseSchema>

export type StopTimerResponse = z.infer<typeof stopTimerResponseSchema>
