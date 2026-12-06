import { vi } from 'vitest'

vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
