import { TEST_ENV } from './test-env'

for (const [name, value] of Object.entries(TEST_ENV)) {
  process.env[name] ??= value
}
