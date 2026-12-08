import { vi } from 'vitest'

vi.stubEnv('DATABASE_URL', 'postgresql://stub:stub@localhost:5432/stub')
vi.stubEnv('REDIS_URL', 'redis://localhost:6379')
vi.stubEnv('WEB_URL', 'http://localhost:5173')
vi.stubEnv('JWT_ACCESS_SECRET', 'test-access-secret-of-at-least-32-chars')
