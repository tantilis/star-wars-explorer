// Integration tests for the generic resource page (pages/ResourceDetailPage),
// which renders every non-film kind from resources/registry.js. The whole app
// is rendered; MSW answers fetch from the fixtures.
import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../axe'
import { renderWithProviders } from '../renderWithProviders'

// Each kind shows its name, its registry-defined facts (formatted), the page title and related links.
describe('Resource pages', () => {
  // One row per kind: route, expected name, a fact label and its formatted value.
  it.each([
    ['/people/1', 'Luke Skywalker', 'Height', '172 cm'],
    ['/planets/1', 'Tatooine', 'Population', '200,000'],
    ['/starships/12', 'X-wing', 'Length', '12.5 m'],
    ['/vehicles/14', 'Snowspeeder', 'Cost', 'Unknown'],
    ['/species/2', 'Droid', 'Average height', 'N/A'],
  ])('%s shows %s with its facts and links', async (route, name, label, value) => {
    renderWithProviders(null, { route })
    expect(await screen.findByRole('heading', { level: 1, name })).toBeInTheDocument()
    const fact = screen.getByText(label).closest('div')
    expect(fact).toHaveTextContent(value)
    expect(document.title).toBe(`${name} — Star Wars Explorer`)
    expect(screen.getByRole('heading', { level: 2, name: 'Films' })).toBeInTheDocument()
    expect(await axeViolations(document, { page: true })).toEqual([])
  })

  it('links a planet to its residents', async () => {
    renderWithProviders(null, { route: '/planets/1' })
    const residents = await screen.findByRole('list', { name: 'Residents' })
    expect(await within(residents).findByRole('link', { name: 'Luke Skywalker' })).toHaveAttribute(
      'href',
      '/people/1',
    )
  })
})
