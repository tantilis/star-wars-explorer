// A character's bio in a side sheet, opened from a film's character list so the
// film stays in view. The sheet is a modal dialog (Radix): it traps focus while
// open, closes on Escape, and hands focus back to the button that opened it.
import { useRef } from 'react'
import { Link } from 'react-router'
import type { ApiError } from '@/api/errors'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { idFromUrl } from '@/domain/ids'
import type { Person } from '@/domain/types'
import { getDefinition } from '@/resources/registry'
import { ErrorPanel } from './ErrorPanel'
import { FactList } from './FactList'
import { FavoriteToggle } from './FavoriteToggle'

export interface CharacterSheetProps {
  person?: Person
  open: boolean
  onOpenChange: (open: boolean) => void
  isLoading: boolean
  error: ApiError | null
  onRetry?: () => void
}

export function CharacterSheet({
  person,
  open,
  onOpenChange,
  isLoading,
  error,
  onRetry,
}: CharacterSheetProps) {
  const people = getDefinition('people')
  // Remember what had focus when the sheet opened, to return focus there on close.
  // (Radix only does this for its own trigger; ours is a button in the list.)
  const opener = useRef<HTMLElement | null>(null)

  const title = person ? person.name : error ? 'Character unavailable' : 'Loading character'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        className="w-full gap-6 overflow-y-auto sm:max-w-md"
        onOpenAutoFocus={() => {
          opener.current = document.activeElement as HTMLElement | null
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          opener.current?.focus()
        }}
      >
        <SheetHeader className="pr-12">
          <SheetTitle className="font-heading text-3xl font-bold [font-stretch:110%]">
            {title}
          </SheetTitle>
          <SheetDescription>Character bio</SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-6">
          {person ? (
            <div className="flex flex-col gap-6">
              <FactList
                facts={people.fields.map((field) => ({
                  label: field.label,
                  value: field.value(person),
                }))}
              />
              <div className="flex items-center gap-3">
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
              <div role="status" aria-busy="true">
                <span className="sr-only">Loading character</span>
                <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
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
