import { z } from 'zod'
import { SOCKET_ERROR_CODE } from '@atrium/shared'

const unauthorizedErrorSchema = z.object({
  data: z.object({ code: z.literal(SOCKET_ERROR_CODE.UNAUTHORIZED) }),
})

export function isUnauthorizedError(error: unknown) {
  return unauthorizedErrorSchema.safeParse(error).success
}
