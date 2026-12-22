// Component tests for the films search form. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, and this one takes no API data.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { defaultFilmFilters } from '@/domain/filmFilters'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { FilmSearchForm } from './FilmSearchForm'

// Renders the form with spy callbacks; currentYear is fixed so messages are predictable.
function setup(initial = defaultFilmFilters) {
  const onSubmit = vi.fn()
  const onReset = vi.fn()
  const view = renderUi(
    <FilmSearchForm initial={initial} currentYear={2026} onSubmit={onSubmit} onReset={onReset} />,
  )
  return { onSubmit, onReset, ...view }
}

// Labels, valid submits, accessible error handling (summary, aria, focus) and reset.
describe('FilmSearchForm', () => {
  it('has visible labels on every control', async () => {
    const { container } = setup()
    expect(screen.getByLabelText('Title, director or producer')).toBeInTheDocument()
    expect(screen.getByLabelText('Released from')).toBeInTheDocument()
    expect(screen.getByLabelText('Released to')).toBeInTheDocument()
    expect(screen.getByLabelText('Order')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })

  it('submits valid filters', async () => {
    const { onSubmit } = setup()
    await userEvent.type(screen.getByLabelText('Title, director or producer'), ' hope ')
    await userEvent.type(screen.getByLabelText('Released from'), '1977')
    await userEvent.selectOptions(screen.getByLabelText('Order'), 'release')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSubmit).toHaveBeenCalledWith({ q: 'hope', from: '1977', to: '', sort: 'release' })
  })

  it('submits with Enter from the text field', async () => {
    const { onSubmit } = setup()
    await userEvent.type(screen.getByLabelText('Title, director or producer'), 'empire{Enter}')
    expect(onSubmit).toHaveBeenCalledWith({ ...defaultFilmFilters, q: 'empire' })
  })

  it('shows accessible errors, a summary, and focuses the first invalid field', async () => {
    const { onSubmit, container } = setup()
    await userEvent.type(screen.getByLabelText('Released from'), '1960')
    await userEvent.type(screen.getByLabelText('Released to'), '1950')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSubmit).not.toHaveBeenCalled()
    const from = screen.getByLabelText('Released from')
    expect(from).toHaveAttribute('aria-invalid', 'true')
    expect(from).toHaveAccessibleDescription(/Enter a year from 1977 to 2026\./)
    expect(from).toHaveFocus()

    const summary = screen.getByRole('alert')
    expect(summary).toHaveTextContent('Fix 2 problems to search')
    expect(summary).toHaveTextContent('Enter a year from 1977 to 2026.')
    expect(await axeViolations(container)).toEqual([])
  })

  it('reports a reversed range on the "to" field', async () => {
    setup()
    await userEvent.type(screen.getByLabelText('Released from'), '2000')
    await userEvent.type(screen.getByLabelText('Released to'), '1990')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    const to = screen.getByLabelText('Released to')
    expect(to).toHaveAttribute('aria-invalid', 'true')
    expect(to).toHaveAccessibleDescription(/end year must be the same as or after the start year/)
    expect(to).toHaveFocus()
  })

  it('links summary entries to their fields', async () => {
    setup()
    await userEvent.type(screen.getByLabelText('Released to'), 'abcd')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByRole('link', { name: 'Enter a year from 1977 to 2026.' })).toHaveAttribute(
      'href',
      '#film-search-to',
    )
  })

  it('moves focus to the field when a summary link is followed, without changing the URL', async () => {
    setup()
    await userEvent.type(screen.getByLabelText('Released to'), 'abcd')
    await userEvent.click(screen.getByRole('button', { name: 'Search' }))
    screen.getByLabelText('Title, director or producer').focus() // focus away from the field
    await userEvent.click(screen.getByRole('link', { name: 'Enter a year from 1977 to 2026.' }))
    expect(screen.getByLabelText('Released to')).toHaveFocus()
    // Following the #fragment would add a history entry (Back would only remove the hash).
    expect(window.location.hash).toBe('')
  })

  it('starts from the given filters and resets them', async () => {
    const { onReset } = setup({ q: 'hope', from: '1977', to: '1983', sort: 'release' })
    expect(screen.getByLabelText('Title, director or producer')).toHaveValue('hope')
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }))
    expect(onReset).toHaveBeenCalledOnce()
    expect(screen.getByLabelText('Title, director or producer')).toHaveValue('')
    expect(screen.getByLabelText('Order')).toHaveValue('episode')
  })
})
