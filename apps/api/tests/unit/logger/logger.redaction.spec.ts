import { pino } from 'pino'
import { describe, expect, test } from 'vitest'
import { LOG_REDACT } from '@common/logger'
import { createLogCapture } from '@tests/support/app/log-capture'

const SECRET = 's3cret-value'

function write(entry: object): string {
  const capture = createLogCapture()

  pino({ redact: LOG_REDACT }, capture.stream).info(entry, 'line')

  return capture.text()
}

describe('LOG_REDACT', () => {
  test.each([
    [
      'the Authorization header of a request',
      { req: { headers: { authorization: SECRET } } },
    ],
    ['the Cookie header of a request', { req: { headers: { cookie: SECRET } } }],
    [
      'the Set-Cookie header of a response',
      { res: { headers: { 'set-cookie': [SECRET] } } },
    ],
    ['a password of a body', { req: { body: { password: SECRET } } }],
    ['a currentPassword of a body', { req: { body: { currentPassword: SECRET } } }],
    ['a newPassword of a body', { req: { body: { newPassword: SECRET } } }],
    ['a password at the top', { password: SECRET }],
    ['a password one level down', { user: { password: SECRET } }],
  ])('hides %s', (_name, entry) => {
    expect(write(entry)).not.toContain(SECRET)
  })

  test('keeps what is not sensitive', () => {
    const line = write({
      req: { method: 'POST', headers: { accept: 'application/json' } },
    })

    expect(line).toContain('application/json')
    expect(line).toContain('POST')
  })
})
