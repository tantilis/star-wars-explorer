// Component tests for the SWAPI-URL link. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, so SWAPI URLs go in as props.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { ResourceLink } from './ResourceLink'

// SWAPI URLs become in-app links; unknown kinds fall back to text.
describe('ResourceLink', () => {
  it('links a SWAPI URL to its page in the app', async () => {
    const { container } = renderUi(
      <ResourceLink url="https://swapi.info/api/planets/1" label="Tatooine" />,
    )
    expect(screen.getByRole('link', { name: 'Tatooine' })).toHaveAttribute('href', '/planets/1')
    expect(await axeViolations(container)).toEqual([])
  })

  it('shows plain text for a link it cannot route', () => {
    renderUi(<ResourceLink url="https://swapi.info/api/wookiees/1" label="Chewie" />)
    expect(screen.getByText('Chewie')).toBeInTheDocument()
    expect(screen.queryByRole('link')).toBeNull()
  })
})
