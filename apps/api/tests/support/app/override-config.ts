import { ConfigService } from '@nestjs/config'
import type { TestingModuleBuilder } from '@nestjs/testing'

export async function overrideConfig(
  builder: TestingModuleBuilder,
  base: TestingModuleBuilder,
  config: Record<string, unknown>,
) {
  const baseConfig = (await base.compile()).get(ConfigService)

  builder.overrideProvider(ConfigService).useValue({
    get: (key: string): unknown => {
      if (key in config) return config[key]

      return baseConfig.get(key)
    },
  })
}
