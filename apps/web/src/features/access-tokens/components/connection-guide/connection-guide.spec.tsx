import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ConnectionGuide } from './connection-guide'

describe('ConnectionGuide', () => {
  test('shows the MCP address built from the origin and the API base URL', () => {
    render(<ConnectionGuide />)

    expect(screen.getByRole('heading', { name: 'Підключення' })).toBeVisible()
    expect(screen.getByText(`${window.location.origin}/api/v1/mcp`)).toBeVisible()
  })

  test('shows a config example with the bearer header', () => {
    render(<ConnectionGuide />)

    const config = screen.getByText(/"mcpServers"/)

    expect(config).toHaveTextContent('"Authorization": "Bearer atr_…"')
    expect(config).toHaveTextContent(`${window.location.origin}/api/v1/mcp`)
  })
})
