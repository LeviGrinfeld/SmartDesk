import { afterEach, beforeEach, vi } from 'vitest'
import { fakeFetch, resetFakeServer } from './fakeServer.js'

beforeEach(() => {
  resetFakeServer()
  vi.stubGlobal('fetch', vi.fn(fakeFetch))
})

afterEach(() => {
  vi.unstubAllGlobals()
})
