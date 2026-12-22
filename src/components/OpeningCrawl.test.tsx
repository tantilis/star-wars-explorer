import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { films } from '../../test/fixtures'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { OpeningCrawl } from './OpeningCrawl'

const hope = films[0]

function preferReducedMotion(reduce: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query) =>
      ({
        matches: reduce && query.includes('prefers-reduced-motion'),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  )
}

afterEach(() => vi.restoreAllMocks())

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
