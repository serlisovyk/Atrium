import type request from 'supertest'
import { timeReportResponseSchema } from '@atrium/shared'

export function readTimeReport(response: request.Response) {
  return timeReportResponseSchema.parse(response.body).report
}
