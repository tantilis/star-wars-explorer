// Component tests for the related-records list. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, so fixture records and ApiErrors go in as props.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { fixture } from '../../test/fixtures'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { RelatedList } from './RelatedList'

const luke = 'https://swapi.info/api/people/1'
const threepio = 'https://swapi.info/api/people/2'
const artoo = 'https://swapi.info/api/people/3'

// One list item as the useResources hook would supply it.
function item(url, extra) {
  return { url, isLoading: false, error: null, retry: () => {}, ...extra }
}

// Per-item states (loaded, loading, failed), onSelect buttons, and the empty case.
describe('RelatedList', () => {
  it('shows loaded names as links, a placeholder while loading, and a retry for a failure', async () => {
    const retry = vi.fn()
    const { container } = renderUi(
      <RelatedList
        label="Characters"
        kind="people"
        items={[
          item(luke, { data: fixture('people', '1') }),
          item(threepio, { isLoading: true }),
          item(artoo, { error: new ApiError('timeout', artoo), retry }),
        ]}
      />,
    )
    const list = screen.getByRole('list', { name: 'Characters' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(3)
    expect(within(list).getByRole('link', { name: 'Luke Skywalker' })).toHaveAttribute(
      'href',
      '/people/1',
    )
    expect(within(list).getByText('Loading character…')).toBeInTheDocument()
    expect(within(list).getByText("Couldn't load this character.")).toBeInTheDocument()

    await userEvent.click(within(list).getByRole('button', { name: 'Retry loading character' }))
    expect(retry).toHaveBeenCalledOnce()
    expect(await axeViolations(container)).toEqual([])
  })

  it('opens items through onSelect when given', async () => {
    const onSelect = vi.fn()
    renderUi(
      <RelatedList
        label="Characters"
        kind="people"
        onSelect={onSelect}
        items={[item(luke, { data: fixture('people', '1') })]}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Luke Skywalker' }))
    expect(onSelect).toHaveBeenCalledWith(luke)
  })

  it('says when there is nothing to list', async () => {
    const { container } = renderUi(<RelatedList label="Vehicles" kind="vehicles" items={[]} />)
    expect(screen.getByText('No vehicles listed.')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})
