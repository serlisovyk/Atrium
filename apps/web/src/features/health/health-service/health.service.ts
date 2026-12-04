import { healthResponseSchema, type HealthResponse } from '@atrium/shared'

const HEALTH_URL = '/api/v1/health'

export async function fetchHealth(): Promise<HealthResponse> {
  const response = await fetch(HEALTH_URL)

  if (!response.ok) {
    throw new Error(
      `The health request failed with status ${String(response.status)}`,
    )
  }

  const payload: unknown = await response.json()

  return healthResponseSchema.parse(payload)
}
