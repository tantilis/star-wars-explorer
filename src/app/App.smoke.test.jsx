// Smoke test for the app layer: renders the real App (router, providers, real
// HTTP client, layout, routes) end to end. The API is faked by MSW
// intercepting fetch at the network level (test/msw), serving the fixtures.
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

// Pins down that the fully wired app boots and reaches the API through the real client.
describe('App smoke test', () => {
  it('boots with the real providers and shows the films from the (mocked) API', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'The films' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'A New Hope' })).toBeInTheDocument()
  })
})
