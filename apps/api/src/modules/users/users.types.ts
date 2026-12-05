import type { User } from '@atrium/shared'

export interface NewUser extends Pick<User, 'email' | 'name'> {
  passwordHash: string
}
