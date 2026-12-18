import { TEST_ENV } from './env'

for (const [name, value] of Object.entries(TEST_ENV)) {
  process.env[name] ??= value
}
