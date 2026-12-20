import type request from 'supertest'
import { errorResponseSchema } from '@atrium/shared'

export function errorCodeOf({ body }: Pick<request.Response, 'body'>) {
  return errorResponseSchema.parse(body).error.code
}
