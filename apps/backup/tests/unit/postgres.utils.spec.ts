import { describe, expect, test } from 'vitest'
import {
  cleanSecrets,
  parseClientMajor,
  parseServerMajor,
  toPgEnv,
} from '@modules/postgres/postgres.utils'

describe('toPgEnv', () => {
  test('gives the connection of the URL to the client programs', () => {
    expect(toPgEnv('postgresql://atrium:secret@db.local:5433/atrium')).toEqual({
      PGHOST: 'db.local',
      PGPORT: '5433',
      PGUSER: 'atrium',
      PGPASSWORD: 'secret',
      PGDATABASE: 'atrium',
      PGCONNECT_TIMEOUT: '10',
    })
  })

  test('decodes the encoded parts', () => {
    expect(
      toPgEnv('postgres://ad%40min:p%40ss%3Aw%2Frd@db/the%20base'),
    ).toMatchObject({
      PGUSER: 'ad@min',
      PGPASSWORD: 'p@ss:w/rd',
      PGDATABASE: 'the base',
      PGPORT: '5432',
    })
  })

  test('drops the parameters of Prisma and keeps those of libpq', () => {
    const env = toPgEnv(
      'postgresql://a:b@db/atrium?schema=public&connection_limit=5&sslmode=require&sslrootcert=/ca.pem&connect_timeout=3',
    )

    expect(env).toEqual({
      PGHOST: 'db',
      PGPORT: '5432',
      PGUSER: 'a',
      PGPASSWORD: 'b',
      PGDATABASE: 'atrium',
      PGSSLMODE: 'require',
      PGSSLROOTCERT: '/ca.pem',
      PGCONNECT_TIMEOUT: '3',
    })
  })

  test('takes a socket folder from the host parameter', () => {
    expect(
      toPgEnv('postgresql://a@localhost/atrium?host=/var/run/postgresql').PGHOST,
    ).toBe('/var/run/postgresql')
  })

  test('takes an IPv6 host without its brackets', () => {
    expect(toPgEnv('postgresql://a@[::1]/atrium').PGHOST).toBe('::1')
  })

  test('sets no user, password or database the URL does not name', () => {
    expect(toPgEnv('postgresql://db')).toEqual({
      PGHOST: 'db',
      PGPORT: '5432',
      PGCONNECT_TIMEOUT: '10',
    })
  })
})

describe('parseClientMajor', () => {
  test.each([
    ['pg_dump (PostgreSQL) 16.16\n', 16],
    ['pg_dump (PostgreSQL) 17.6 (Debian 17.6-1.pgdg120+1)\n', 17],
    ['pg_dump (PostgreSQL) 18beta1\n', 18],
  ])('reads the major of %s', (output, major) => {
    expect(parseClientMajor(output)).toBe(major)
  })

  test('refuses an answer without a version', () => {
    expect(() => parseClientMajor('what\n')).toThrow('pg_dump --version')
  })
})

describe('parseServerMajor', () => {
  test('reads the major of the version number', () => {
    expect(parseServerMajor('160016\n')).toBe(16)
  })

  test('refuses an answer that is not a number', () => {
    expect(() => parseServerMajor('\n')).toThrow('server_version_num')
  })
})

describe('cleanSecrets', () => {
  const url = 'postgresql://atrium:p%40ss%3Aword@db/atrium'

  test('removes the password as written and as decoded', () => {
    expect(cleanSecrets('p@ss:word and p%40ss%3Aword', url)).toBe(
      '[redacted] and [redacted]',
    )
  })

  test('removes the credentials of any connection string', () => {
    expect(
      cleanSecrets('failed: postgres://u:other@host:5432/db?sslmode=x', url),
    ).toBe('failed: postgres://[redacted]@host:5432/db?sslmode=x')
  })

  test('keeps the text of a URL without a password', () => {
    expect(cleanSecrets('no atrium here', 'postgresql://atrium@db/atrium')).toBe(
      'no atrium here',
    )
  })
})
