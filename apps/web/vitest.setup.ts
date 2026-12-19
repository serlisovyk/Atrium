import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { HttpStatusCode } from 'axios'
import { afterEach, beforeEach, vi } from 'vitest'
import { installBrowserStubs } from '@atrium/ui/testing'
import { i18n } from '@shared/i18n'
import { useAuthStore } from '@shared/session'
import { fakeSocket } from '@shared/testing/fake-socket'
import { installRequestOrigin } from '@shared/testing/install-request-origin'
import { stubFetch } from '@shared/testing/stub-fetch'
import { stubMatchMedia } from '@shared/testing/stub-match-media'

const ASYNC_UTIL_TIMEOUT_MS = 3000

configure({ asyncUtilTimeout: ASYNC_UTIL_TIMEOUT_MS })

vi.mock('socket.io-client', () => ({
  io: (options: object) => {
    fakeSocket.options = options

    return fakeSocket
  },
}))

installBrowserStubs()

installRequestOrigin()

window.scrollTo = () => undefined

beforeEach(async () => {
  stubMatchMedia()
  stubFetch(HttpStatusCode.Unauthorized, {})
  await i18n.changeLanguage('uk')
})

afterEach(() => {
  cleanup()
  fakeSocket.reset()
  useAuthStore.getState().clear()
})
