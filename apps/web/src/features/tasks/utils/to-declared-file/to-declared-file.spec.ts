import { describe, expect, test } from 'vitest'
import { toDeclaredFile } from './to-declared-file'

function declaredType(name: string, type: string) {
  return toDeclaredFile(new File(['x'], name, { type })).type
}

describe('toDeclaredFile', () => {
  test('keeps a type the task takes', () => {
    expect(declaredType('a.zip', 'application/zip')).toBe('application/zip')
    expect(declaredType('a.bin', 'application/pdf')).toBe('application/pdf')
  })

  test.each([
    ['site.ZIP', 'application/x-zip-compressed', 'application/zip'],
    ['data.csv', 'application/vnd.ms-excel', 'text/csv'],
    ['notes.md', '', 'text/markdown'],
    ['old.rar', 'application/vnd.rar', 'application/x-rar-compressed'],
  ])('declares %s by its extension', (name, type, declared) => {
    expect(declaredType(name, type)).toBe(declared)
  })

  test('leaves an unknown file as it is', () => {
    expect(declaredType('run.exe', 'application/x-msdownload')).toBe(
      'application/x-msdownload',
    )
    expect(declaredType('README', '')).toBe('')
  })
})
