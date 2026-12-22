// The film's opening crawl, tilted back into space and scrolling away like the
// films' openings. Moving text must be pausable (WCAG 2.2.2), so there is a
// Pause/Play button; with "reduce motion" turned on it is plain static text.
// The full text is always in the page, so screen readers read it normally.
import { Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { toRoman } from '@/domain/format'
import { usePrefersReducedMotion } from '@/lib/usePrefersReducedMotion'

export interface OpeningCrawlProps {
  text: string
  title: string
  episode: number
}

/** SWAPI separates the crawl's paragraphs with blank lines (\r\n\r\n). */
function paragraphs(text: string): string[] {
  return text
    .split(/\r?\n\s*\r?\n/)
    .map((p) => p.replace(/\s*\r?\n\s*/g, ' ').trim())
    .filter(Boolean)
}

export function OpeningCrawl({ text, title, episode }: OpeningCrawlProps) {
  const reduceMotion = usePrefersReducedMotion()
  const [paused, setPaused] = useState(false)

  const content = (
    <>
      <p className="text-center text-lg">Episode {toRoman(episode)}</p>
      <p className="mb-6 text-center font-heading text-3xl font-bold uppercase [font-stretch:115%]">
        {title}
      </p>
      {paragraphs(text).map((p, i) => (
        <p key={i} className="mb-5">
          {p}
        </p>
      ))}
    </>
  )

  if (reduceMotion) {
    return <div className="mx-auto max-w-prose text-lg leading-relaxed text-gold">{content}</div>
  }

  return (
    <div>
      {/* The perspective lives on the viewport; the text slides up through it. */}
      <div className="relative h-80 overflow-hidden [perspective:320px] sm:h-96 [mask-image:linear-gradient(to_bottom,transparent,black_30%)]">
        <div
          className="crawl-text absolute inset-x-0 bottom-0 mx-auto max-w-xl px-4 text-justify text-xl leading-relaxed text-gold sm:text-2xl"
          data-paused={paused}
        >
          {content}
        </div>
      </div>
      <Button variant="outline" size="lg" className="mt-3" onClick={() => setPaused((p) => !p)}>
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
        {paused ? 'Play crawl' : 'Pause crawl'}
      </Button>
    </div>
  )
}
