// Component tests for the loading placeholder. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, and this one takes no API data.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { LoadingGrid } from './LoadingGrid'

// The placeholder is one busy status region, with skeletons hidden from screen readers.
describe('LoadingGrid', () => {
  it('is a busy region that announces loading, with hidden skeletons', async () => {
    const { container } = renderUi(<LoadingGrid variant="cards" count={3} label="Loading films" />)
    const status = screen.getByRole('status')
    expect(status).toHaveAttribute('aria-busy', 'true')
    expect(status).toHaveTextContent('Loading films')
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(3)
    expect(await axeViolations(container)).toEqual([])
  })
})
