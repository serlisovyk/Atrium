import { Server } from 'node:http'
import type { INestApplication } from '@nestjs/common'

function isHttpServer(value: unknown): value is Server {
  return value instanceof Server
}

export function readHttpServer(app: INestApplication): Server {
  const server: unknown = app.getHttpServer()

  if (!isHttpServer(server)) throw new TypeError('The app has no HTTP server')

  return server
}
