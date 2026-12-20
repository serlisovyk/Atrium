import type * as argon2 from 'argon2'
import { vi } from 'vitest'
import { withCheapArgon2 } from '@tests/support/fakes/cheap-argon2'

vi.mock('argon2', async (importOriginal) =>
  withCheapArgon2(await importOriginal<typeof argon2>()),
)
