// A character's bio in a side sheet, opened from a film's character list so the
// film stays in view. The sheet is a modal dialog (Radix): it traps focus while
// open, closes on Escape, and hands focus back to the button that opened it.
//
// Layer: components. Rendered by pages/FilmDetailPage.jsx, which owns the
// open state and loads the person (props in, markup out; this never fetches).
// Which facts to show comes from the resource registry, so adding a field to
// "people" there changes this sheet too (open/closed).
import { useRef } from 'react'
import { Link } from 'react-router'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { idFromUrl } from '@/domain/ids'
import { getDefinition } from '@/resources/registry'
import { ErrorPanel } from './ErrorPanel'
import { FactList } from './FactList'
import { FavoriteToggle } from './FavoriteToggle'

/**
 * The character sheet: the person's facts, or a loading or error state.
 * Controlled: the parent decides whether it is open (`open`) and is told when
 * the user closes it (`onOpenChange(false)`), like an Angular @Input/@Output pair.
 * @param {{ person?: import('@/domain/types').Person, open: boolean, onOpenChange: (open: boolean) => void, isLoading: boolean, error: import('@/api/errors').ApiError | null, onRetry?: () => void }} props
 *   person: the loaded record, if any. error/onRetry: show a failure with a retry button.
 */
export function CharacterSheet({ person, open, onOpenChange, isLoading, error, onRetry }) {
  const people = getDefinition('people')
  // Remember what had focus when the sheet opened, to return focus there on close.
  // (Radix only does this for its own trigger; ours is a button in the list.)
  // useRef: a value kept across renders that doesn't trigger a re-render when set.
  const opener = useRef(null)

  // The dialog's accessible name follows its state.
  const title = person ? person.name : error ? 'Character unavailable' : 'Loading character'

  return (
    // Radix Dialog (styled as a sheet) renders into a portal at the end of
    // <body>, traps Tab inside itself, hides the rest of the page from screen
    // readers, and closes on Escape or an outside click via onOpenChange.
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        // Full screen width on phones, a 448 px panel from sm (640 px) up. The
        // data-[side=right]: prefix matches the generated sheet's own width
        // classes, so cn() replaces them (a plain w-full would lose to their
        // more specific attribute selector and leave the sheet at 3/4 width).
        className="gap-6 overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-md"
        // Runs as the dialog opens, before Radix moves focus inside it, so
        // activeElement is still the button that was clicked.
        onOpenAutoFocus={() => {
          opener.current = document.activeElement
        }}
        // preventDefault cancels Radix's own focus return (which would go to
        // <body>, as there is no Radix trigger); focus goes back to the opener instead.
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          opener.current?.focus()
        }}
      >
        {/* SheetTitle/SheetDescription become the dialog's aria-labelledby and
            aria-describedby. pr-12 leaves room for the close button. */}
        <SheetHeader className="pr-12">
          <SheetTitle className="font-heading text-3xl font-bold [font-stretch:110%]">
            {title}
          </SheetTitle>
          <SheetDescription>Character bio</SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-6">
          {/* Conditional rendering with nested ternaries: loaded → facts,
              failed → error panel, otherwise the loading placeholder. */}
          {person ? (
            <div className="flex flex-col gap-6">
              {/* The registry decides which facts a person has and how each is formatted. */}
              <FactList
                facts={people.fields.map((field) => ({
                  label: field.label,
                  value: field.value(person),
                }))}
              />
              <div className="flex items-center gap-3">
                {/* Close the sheet as we navigate, so it isn't left open over the new page. */}
                <Link
                  to={people.path(idFromUrl(person.url))}
                  className="inline-flex min-h-11 items-center rounded-md bg-gold px-5 font-bold text-primary-foreground hover:bg-gold/90"
                  onClick={() => onOpenChange(false)}
                >
                  View full profile
                </Link>
                <FavoriteToggle favorite={{ url: person.url, kind: 'people', name: person.name }} />
              </div>
            </div>
          ) : error ? (
            <ErrorPanel title="This character didn't load" error={error} onRetry={onRetry} />
          ) : (
            isLoading && (
              // role="status" announces "Loading character" once; the skeleton
              // shapes are aria-hidden so they aren't read out.
              <div role="status" aria-busy="true">
                <span className="sr-only">Loading character</span>
                <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
                  {/* Index keys are fine here: the placeholders never reorder. */}
                  {Array.from({ length: 6 }, (_, i) => (
                    <Skeleton key={i} className="h-12" />
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
