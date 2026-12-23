// Component tests for the character bio sheet. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, so fixture people and ApiErrors go in as props.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/api/errors'
import { fixture } from '../../test/fixtures'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { CharacterSheet } from './CharacterSheet'

const luke = fixture('people', '1')

/** A button that opens the sheet, like a character in the film's list. */
function Harness(props) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Luke Skywalker</button>
      <CharacterSheet
        open={open}
        onOpenChange={setOpen}
        person={props.person}
        isLoading={props.isLoading ?? false}
        error={props.error ?? null}
      />
    </>
  )
}

// The sheet as a modal dialog: name, focus trap, focus return, loading and error states.
describe('CharacterSheet', () => {
  it('shows the bio as a labelled dialog', async () => {
    renderUi(<Harness person={luke} />)
    await userEvent.click(screen.getByRole('button', { name: 'Luke Skywalker' }))

    const dialog = screen.getByRole('dialog', { name: 'Luke Skywalker' })
    expect(dialog).toHaveTextContent('172 cm')
    expect(dialog).toHaveTextContent('77 kg')
    expect(screen.getByRole('link', { name: 'View full profile' })).toHaveAttribute(
      'href',
      '/people/1',
    )
    expect(await axeViolations(document.body)).toEqual([])
  })

  it('closes on Escape and returns focus to the button that opened it', async () => {
    renderUi(<Harness person={luke} />)
    const opener = screen.getByRole('button', { name: 'Luke Skywalker' })
    await userEvent.click(opener)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(opener).toHaveFocus()
  })

  it('keeps focus inside while open', async () => {
    renderUi(<Harness person={luke} />)
    await userEvent.click(screen.getByRole('button', { name: 'Luke Skywalker' }))
    const dialog = screen.getByRole('dialog')
    for (let i = 0; i < 8; i++) {
      await userEvent.tab()
      expect(document.activeElement.closest('[role="dialog"]')).toBe(dialog)
    }
  })

  it('announces loading', async () => {
    renderUi(<Harness isLoading />)
    await userEvent.click(screen.getByRole('button', { name: 'Luke Skywalker' }))
    expect(screen.getByRole('dialog', { name: 'Loading character' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Loading character')
    expect(await axeViolations(document.body)).toEqual([])
  })

  it('shows an error with a retry', async () => {
    const onRetry = vi.fn()
    function WithRetry() {
      return (
        <CharacterSheet
          open
          onOpenChange={() => {}}
          isLoading={false}
          error={new ApiError('network', 'u')}
          onRetry={onRetry}
        />
      )
    }
    renderUi(<WithRetry />)
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't reach the Star Wars archives.")
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
