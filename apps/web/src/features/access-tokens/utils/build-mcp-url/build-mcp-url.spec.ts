import { describe, expect, test } from 'vitest'
import { buildMcpUrl } from './build-mcp-url'

describe('buildMcpUrl', () => {
  test('is the MCP path under the API base URL of the origin', () => {
    expect(buildMcpUrl('https://atrium.example')).toBe(
      'https://atrium.example/api/v1/mcp',
    )
  })
})
