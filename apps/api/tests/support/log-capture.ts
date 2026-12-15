import { Writable } from 'node:stream'

export interface LogLine {
  level: number
  msg?: string
  requestId?: string
  userId?: string
  workspaceId?: string
  responseTime?: number
  req?: { method: string; path: string }
  res?: { statusCode: number }
  err?: { message: string; stack: string }
  [key: string]: unknown
}

export interface LogCapture {
  stream: Writable
  text: () => string
  lines: () => LogLine[]
  clear: () => void
}

export function createLogCapture(): LogCapture {
  let text = ''

  const stream = new Writable({
    write(chunk: Buffer, _encoding, done) {
      text += chunk.toString()
      done()
    },
  })

  return {
    stream,
    text: () => text,
    lines: () =>
      text
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as LogLine),
    clear: () => {
      text = ''
    },
  }
}

export function createDiscardStream(): Writable {
  return new Writable({
    write(_chunk, _encoding, done) {
      done()
    },
  })
}
