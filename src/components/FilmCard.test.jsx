// Component tests for film cards and the films grid. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, so fixture films go in as props.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { films } from '../../test/fixtures'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { FilmCard } from './FilmCard'
import { FilmGrid } from './FilmGrid'

const hope = films[0]

// A card shows the film's link, episode, director, year and star, with readable fallbacks.
describe('FilmCard', () => {
  it('links to the film and shows its episode, director and year', async () => {
    const { container } = renderUi(
      <ul>
        <FilmCard film={hope} />
      </ul>,
    )
    expect(screen.getByRole('link', { name: 'A New Hope' })).toHaveAttribute('href', '/films/1')
    expect(screen.getByText('Episode IV')).toBeInTheDocument()
    expect(screen.getByText('George Lucas')).toBeInTheDocument()
    expect(screen.getByText('1977')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Favorite A New Hope' })).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('shows readable text for unknown director and date', () => {
    renderUi(
      <ul>
        <FilmCard film={{ ...hope, director: '', release_date: 'unknown' }} />
      </ul>,
    )
    const facts = screen.getAllByRole('definition').map((dd) => dd.textContent)
    expect(facts).toEqual(['—', 'Unknown'])
  })
})

// The grid is a labelled list that keeps the caller's order.
describe('FilmGrid', () => {
  it('renders the films as a list, in the order given', async () => {
    const { container } = renderUi(<FilmGrid films={films} />)
    const items = within(screen.getByRole('list', { name: 'Films' })).getAllByRole('listitem')
    expect(items.map((li) => within(li).getByRole('heading').textContent)).toEqual(
      films.map((f) => f.title),
    )
    expect(await axeViolations(container)).toEqual([])
  })
})
