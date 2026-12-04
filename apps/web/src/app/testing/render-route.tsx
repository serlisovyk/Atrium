import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { Providers } from '@app/providers'
import { createAppRouter } from '@app/router'

export async function renderRoute(path: string) {
  const router = createAppRouter(createMemoryHistory({ initialEntries: [path] }))

  await router.load()

  return render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  )
}
