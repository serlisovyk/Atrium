import { Injectable } from '@nestjs/common'
import { hash, verify } from 'argon2'
import { DUMMY_PASSWORD } from './users.constants'

@Injectable()
export class PasswordsService {
  private readonly dummyPasswordHash = hash(DUMMY_PASSWORD)

  async matches(passwordHash: string | null, password: string): Promise<boolean> {
    const comparedHash = passwordHash ?? (await this.dummyPasswordHash)

    const isSame = await verify(comparedHash, password)

    return passwordHash !== null && isSame
  }
}
