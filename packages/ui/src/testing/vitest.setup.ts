import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'
import { installBrowserStubs } from './install-browser-stubs'

installBrowserStubs()

afterEach(() => {
  cleanup()
})
