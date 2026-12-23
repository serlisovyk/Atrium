import { ConfigService } from '@nestjs/config'
import { Test, type TestingModuleBuilder } from '@nestjs/testing'
import { AppModule } from '@app/module'
import { validateEnv, type AppEnv } from '@common/config'

export async function createIntegrationApp(
  overrides: Partial<AppEnv>,
  customize: (builder: TestingModuleBuilder) => TestingModuleBuilder = (builder) =>
    builder,
) {
  const env = { ...validateEnv(process.env), ...overrides }

  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ConfigService)
    .useValue(new ConfigService(env))

  const moduleRef = await customize(builder).compile()

  return moduleRef.init()
}
