import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App smoke test', () => {
  it('boots with the real providers and shows the films from the (mocked) API', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'The films' })).toBeInTheDocument()
    expect(await screen.findByRole('link', { name: 'A New Hope' })).toBeInTheDocument()
  })
})
