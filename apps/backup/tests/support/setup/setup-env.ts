import { vi } from 'vitest'
import { TEST_ENV } from './test-env'

for (const [name, value] of Object.entries(TEST_ENV)) vi.stubEnv(name, value)
