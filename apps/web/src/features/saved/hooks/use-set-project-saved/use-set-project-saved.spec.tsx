import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { PROJECT } from '@features/projects/testing'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { useToastStore } from '@shared/toast'
import { stubSavedApi } from '../../testing'
import { useSetProjectSaved } from './use-set-project-saved'

afterEach(() => {
  useToastStore.getState().close()
})

describe('useSetProjectSaved', () => {
  test('shows no error and no toast while the server accepts', async () => {
    const { writes } = stubSavedApi()

    const { result } = renderHookWithQuery(() => {
      return useSetProjectSaved('ada-lab', PROJECT.key)
    })

    act(() => result.current.setSaved(PROJECT.id, true))

    await waitFor(() => expect(writes).toHaveLength(1))

    expect(result.current.isError).toBe(false)
    expect(useToastStore.getState().message).toBeNull()
  })

  test('reports isError and shows the toast when the server refuses', async () => {
    const { failWrites } = stubSavedApi()

    failWrites(true)

    const { result } = renderHookWithQuery(() => {
      return useSetProjectSaved('ada-lab', PROJECT.key)
    })

    act(() => result.current.setSaved(PROJECT.id, true))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(useToastStore.getState().message).toBe('Не вдалося зберегти')
  })
})
