import { act, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { PROJECT } from '@features/projects/testing'
import { FOOTER_TASK } from '@features/tasks/testing'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { useToastStore } from '@shared/toast'
import { stubSavedApi } from '../../testing'
import { useSetTaskSaved } from './use-set-task-saved'

afterEach(() => {
  useToastStore.getState().close()
})

describe('useSetTaskSaved', () => {
  test('shows no error and no toast while the server accepts', async () => {
    const { writes } = stubSavedApi()

    const { result } = renderHookWithQuery(() => {
      return useSetTaskSaved('ada-lab', PROJECT.key)
    })

    act(() => result.current.setSaved(FOOTER_TASK.id, true))

    await waitFor(() => expect(writes).toHaveLength(1))

    expect(result.current.isError).toBe(false)
    expect(useToastStore.getState().message).toBeNull()
  })

  test('reports isError and shows the toast when the server refuses', async () => {
    const { failWrites } = stubSavedApi()

    failWrites(true)

    const { result } = renderHookWithQuery(() => {
      return useSetTaskSaved('ada-lab', PROJECT.key)
    })

    act(() => result.current.setSaved(FOOTER_TASK.id, true))

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(useToastStore.getState().message).toBe('Не вдалося зберегти')
  })
})
