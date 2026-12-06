import { z } from 'zod'

const userAgentDataSchema = z.object({ platform: z.string() })

export function isMacPlatform() {
  const userAgentData = userAgentDataSchema.safeParse(
    Reflect.get(navigator, 'userAgentData'),
  )

  const platform = userAgentData.success
    ? userAgentData.data.platform
    : navigator.platform

  return /mac/i.test(platform)
}
