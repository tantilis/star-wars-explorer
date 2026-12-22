// The film's opening crawl, tilted back into space and scrolling away like the
// films' openings. Moving text must be pausable (WCAG 2.2.2), so there is a
// Pause/Play button; with "reduce motion" turned on it is plain static text.
// The full text is always in the page, so screen readers read it normally.
//
// Layer: components (presentational). Rendered by FilmDetailPage. The
// animation itself is CSS (.crawl-text in index.css); this file only switches
// it between running, paused and off.
import { Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toRoman } from '@/domain/format'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

/**
 * SWAPI separates the crawl's paragraphs with blank lines (\r\n\r\n); single
 * line breaks inside a paragraph are just wrapping, so they become spaces.
 * @param {string} text
 * @returns {string[]}
 */
function paragraphs(text) {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.replace(/\s*\r?\n\s*/g, ' ').trim())
    .filter(Boolean)
}

/**
 * The crawl with a Pause/Play button, or static text under reduced motion.
 * @param {{ text: string, title: string, episode: number }} props
 */
export function OpeningCrawl({ text, title, episode }) {
  // Custom hook (a function starting with "use" that calls other hooks):
  // the OS "reduce motion" setting, kept up to date.
  const reduceMotion = usePrefersReducedMotion()
  // useState: local UI state; setPaused re-renders with the new value.
  const [paused, setPaused] = useState(false)

  // The text is built once and used by both layouts below. <>...</> is a
  // Fragment: groups elements without adding a wrapper to the DOM.
  const content = (
    <>
      <p className="text-center text-lg">Episode {toRoman(episode)}</p>
      <p className="mb-6 text-center font-heading text-3xl font-bold uppercase [font-stretch:115%]">
        {title}
      </p>
      {/* Index keys are fine: the paragraphs are fixed text that never reorders. */}
      {paragraphs(text).map((p, i) => (
        <p key={i} className="mb-5">
          {p}
        </p>
      ))}
    </>
  )

  // Early return: with reduced motion, plain text and no button.
  if (reduceMotion) {
    return <div className="mx-auto max-w-prose text-lg leading-relaxed text-gold">{content}</div>
  }

  return (
    <div>
      {/* The perspective lives on the viewport; the text slides up through it. */}
      <div className="relative h-80 overflow-hidden [perspective:320px] sm:h-96 [mask-image:linear-gradient(to_bottom,transparent,black_30%)]">
        {/* data-paused drives the CSS (animation-play-state: paused). */}
        <div
          className="crawl-text absolute inset-x-0 bottom-0 mx-auto max-w-xl px-4 text-xl sm:text-justify leading-relaxed text-gold sm:text-2xl"
          data-paused={paused}
        >
          {content}
        </div>
      </div>
      {/* setPaused(p => !p): the updater form, which flips the latest value. */}
      <Button variant="outline" size="lg" className="mt-3" onClick={() => setPaused((p) => !p)}>
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        {paused ? 'Play crawl' : 'Pause crawl'}
      </Button>
    </div>
  )
}
