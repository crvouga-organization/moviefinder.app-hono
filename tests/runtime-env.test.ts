import { expect, test } from 'bun:test'
import { createApp } from '../src/app'
import { authOrigin, requireRuntimeEnv } from '../src/runtime-env'

test('the health endpoint works without loading credentials or opening a database', async () => {
  const response = await createApp().request('/health')
  expect(response.status).toBe(200)
  expect(await response.text()).toBe('ok')
})

test('missing settings fail with the variable name', () => {
  expect(() => requireRuntimeEnv('MISSING_TEST_SETTING')).toThrow(
    'Missing required environment variable: MISSING_TEST_SETTING',
  )
})

test('sign-in requires an explicit origin and accepts a project-specific port', () => {
  const original = process.env.BETTER_AUTH_URL
  try {
    delete process.env.BETTER_AUTH_URL
    expect(authOrigin).toThrow('BETTER_AUTH_URL')
    for (const value of [
      ' ',
      'file:///etc',
      'https://*.example.org',
      'https://example.org/login',
      'https://user@example.org',
    ]) {
      process.env.BETTER_AUTH_URL = value
      expect(authOrigin).toThrow('BETTER_AUTH_URL')
    }
    process.env.BETTER_AUTH_URL = 'https://cinema.example.org:9443/'
    expect(authOrigin()).toBe('https://cinema.example.org:9443')
  } finally {
    if (original === undefined) delete process.env.BETTER_AUTH_URL
    else process.env.BETTER_AUTH_URL = original
  }
})
