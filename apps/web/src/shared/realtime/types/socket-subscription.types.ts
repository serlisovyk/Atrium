import type { ZodType } from 'zod'

export interface SocketSubscription<Event> {
  name: string
  schema: ZodType<Event>
}
