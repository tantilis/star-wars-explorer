// Component tests for the empty-list message. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, and this one takes no API data.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { EmptyState } from './EmptyState'

// The empty message shows its title and hint accessibly.
describe('EmptyState', () => {
  it('shows a title and a hint', async () => {
    const { container } = renderUi(<EmptyState title="No films match" hint="Try another word." />)
    expect(screen.getByText('No films match')).toBeInTheDocument()
    expect(screen.getByText('Try another word.')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})
