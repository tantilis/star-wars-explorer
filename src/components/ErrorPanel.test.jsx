// Component tests for the error panel. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, so ApiErrors go in as props.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { ErrorPanel } from './ErrorPanel'

// Each failure kind gets the right wording, and a retry only where it can help.
describe('ErrorPanel', () => {
  it('explains a network failure and retries on click', async () => {
    const onRetry = vi.fn()
    const { container } = renderUi(
      <ErrorPanel error={new ApiError('network', 'u')} onRetry={onRetry} />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't reach the Star Wars archives.")
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
    expect(await axeViolations(container)).toEqual([])
  })

  it('says a timeout is a reach problem too', () => {
    renderUi(<ErrorPanel error={new ApiError('timeout', 'u')} />)
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't reach the Star Wars archives.")
  })

  it('says "Not found." for a 404, without a retry button', () => {
    renderUi(<ErrorPanel error={new ApiError('http', 'u', 404)} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Not found.')
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('describes unreadable data and other errors', () => {
    renderUi(<ErrorPanel title="Films failed" error={new ApiError('parse', 'u')} />)
    expect(screen.getByRole('alert')).toHaveTextContent('Films failed')
    expect(screen.getByRole('alert')).toHaveTextContent('unexpected data')
  })
})
