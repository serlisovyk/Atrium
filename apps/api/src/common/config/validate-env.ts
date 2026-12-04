import { envSchema } from './env.schema'
import { groupEnvByDomain } from './group-env-by-domain.utils'
import type { AppEnv } from './env.types'

export function validateEnv(source: Record<string, unknown>): AppEnv {
  const result = envSchema.safeParse(groupEnvByDomain(source))

  if (!result.success) {
    const issues = result.error.issues.map(
      ({ path, message }) => `  - ${path.join('.')}: ${message}`,
    )

    throw new Error(`Invalid environment configuration:\n${issues.join('\n')}`)
  }

  return result.data
}
