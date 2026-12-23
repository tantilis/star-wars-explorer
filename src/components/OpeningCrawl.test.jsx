// Component tests for the opening crawl. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, so a fixture film go in as props.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { films } from '../../test/fixtures'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { OpeningCrawl } from './OpeningCrawl'

const hope = films[0]

// Fakes the OS "reduce motion" setting by stubbing window.matchMedia.
function preferReducedMotion(reduce) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query) => ({
    matches: reduce && query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    // The deprecated listener API and dispatchEvent complete the MediaQueryList shape.
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }))
}

afterEach(() => vi.restoreAllMocks())

// Crawl text, pause/play, and the static reduced-motion version.
describe('OpeningCrawl', () => {
  it('renders the crawl paragraphs under the episode and title', async () => {
    preferReducedMotion(false)
    const { container } = renderUi(
      <OpeningCrawl text={hope.opening_crawl} title={hope.title} episode={hope.episode_id} />,
    )
    expect(screen.getByText('Episode IV')).toBeInTheDocument()
    expect(screen.getByText(/It is a period of civil war\./)).toBeInTheDocument()
    expect(container.querySelectorAll('.crawl-text p').length).toBeGreaterThan(1)
    expect(await axeViolations(container)).toEqual([])
  })

  it('can be paused and played again', async () => {
    preferReducedMotion(false)
    const { container } = renderUi(
      <OpeningCrawl text={hope.opening_crawl} title={hope.title} episode={hope.episode_id} />,
    )
    const crawl = container.querySelector('.crawl-text')
    await userEvent.click(screen.getByRole('button', { name: 'Pause crawl' }))
    expect(crawl).toHaveAttribute('data-paused', 'true')
    await userEvent.click(screen.getByRole('button', { name: 'Play crawl' }))
    expect(crawl).toHaveAttribute('data-paused', 'false')
  })

  it('is static text with no animation when reduced motion is preferred', async () => {
    preferReducedMotion(true)
    const { container } = renderUi(
      <OpeningCrawl text={hope.opening_crawl} title={hope.title} episode={hope.episode_id} />,
    )
    expect(container.querySelector('.crawl-text')).toBeNull()
    expect(screen.queryByRole('button', { name: /crawl/ })).toBeNull()
    expect(screen.getByText(/It is a period of civil war\./)).toBeVisible()
    expect(await axeViolations(container)).toEqual([])
  })
})
