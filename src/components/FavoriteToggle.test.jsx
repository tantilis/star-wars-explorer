import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { FavoriteToggle } from './FavoriteToggle'

const hope = { url: 'https://swapi.info/api/films/1', kind: 'films', name: 'A New Hope' }

describe('FavoriteToggle', () => {
  it('is a toggle button that adds and removes a favorite', async () => {
    const { container, store } = renderUi(<FavoriteToggle favorite={hope} />)
    // One fixed name; the state is carried by aria-pressed alone (so screen
    // readers don't hear it twice).
    const button = screen.getByRole('button', { name: 'Favorite A New Hope' })
    expect(button).toHaveAttribute('aria-pressed', 'false')

    await userEvent.click(button)
    expect(store.load()).toEqual([hope])
    expect(button).toHaveAccessibleName('Favorite A New Hope')
    expect(button).toHaveAttribute('aria-pressed', 'true')
    expect(await axeViolations(container)).toEqual([])
  })

  it('works from the keyboard', async () => {
    const { store } = renderUi(<FavoriteToggle favorite={hope} />)
    await userEvent.tab()
    await userEvent.keyboard('{Enter}')
    expect(store.load()).toEqual([hope])
    await userEvent.keyboard(' ')
    expect(store.load()).toEqual([])
  })
})
