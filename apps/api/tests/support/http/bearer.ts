import { randomUUID } from 'node:crypto'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'

export async function bearerOf(jwtService: JwtService, userId: string) {
  return `Bearer ${await jwtService.signAsync({ sub: userId, sid: randomUUID() })}`
}

export async function sendAs(
  server: App,
  jwtService: JwtService,
  method: 'get' | 'post' | 'patch' | 'delete',
  userId: string,
  path: string,
  body?: object,
) {
  const pending = request(server)
    [method](path)
    .set('Authorization', await bearerOf(jwtService, userId))

  if (!body) return pending

  return pending.send(body)
}
