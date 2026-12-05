import { useQueryClient } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { QueryProvider } from './query-provider'

describe('QueryProvider', () => {
  test('keeps the same client across re-renders', () => {
    const seenClients = new Set<unknown>()

    function Probe() {
      seenClients.add(useQueryClient())

      return null
    }

    const { rerender } = render(
      <QueryProvider>
        <Probe />
      </QueryProvider>,
    )

    rerender(
      <QueryProvider>
        <Probe />
      </QueryProvider>,
    )

    expect(seenClients.size).toBe(1)
  })
})
