import { describe, expect, test } from 'vitest'
import { buildMcpConfig } from './build-mcp-config'

describe('buildMcpConfig', () => {
  test('is a JSON config of one HTTP server with a bearer header', () => {
    const config: unknown = JSON.parse(
      buildMcpConfig('https://atrium.example/api/v1/mcp'),
    )

    expect(config).toEqual({
      mcpServers: {
        atrium: {
          type: 'http',
          url: 'https://atrium.example/api/v1/mcp',
          headers: { Authorization: 'Bearer atr_…' },
        },
      },
    })
  })

  test('is indented for reading', () => {
    expect(buildMcpConfig('https://atrium.example/api/v1/mcp')).toContain('\n  "')
  })
})
