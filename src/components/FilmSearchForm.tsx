// The films page's search form (react-hook-form + zod).
//
// Accessibility follows the GOV.UK / USWDS error pattern: every control has a
// visible label; after a failed submit each invalid field gets aria-invalid and
// its message (linked with aria-describedby), an error summary is announced
// (role="alert") with links to the fields, and focus moves to the first
// invalid field.
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, type FieldErrors } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { createFilmFiltersSchema, defaultFilmFilters, type FilmFilters } from '@/domain/filmFilters'

export interface FilmSearchFormProps {
  initial: FilmFilters
  /** Latest valid release year (passed in so tests don't depend on the clock). */
  currentYear: number
  onSubmit: (filters: FilmFilters) => void
  onReset: () => void
}

/** Field order: the error summary lists problems in the order the fields appear. */
const FIELDS = ['q', 'from', 'to', 'sort'] as const
const fieldId = (name: (typeof FIELDS)[number]) => `film-search-${name}`
const errorId = (name: (typeof FIELDS)[number]) => `film-search-${name}-error`

export function FilmSearchForm({ initial, currentYear, onSubmit, onReset }: FilmSearchFormProps) {
  const [schema] = useState(() => createFilmFiltersSchema(currentYear))
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitted },
  } = useForm<FilmFilters>({
    resolver: zodResolver(schema),
    defaultValues: initial,
    // Validate on submit first, then re-check as the user corrects a field.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
  })

  const problems = FIELDS.flatMap((name) => {
    const message = (errors as FieldErrors<FilmFilters>)[name]?.message
    return message ? [{ name, message }] : []
  })

  /** Props tying a control to its error message, if it has one. */
  const describedBy = (name: (typeof FIELDS)[number]) =>
    errors[name]
      ? { 'aria-invalid': true as const, 'aria-describedby': errorId(name) }
      : { 'aria-invalid': false as const }

  const fieldError = (name: (typeof FIELDS)[number]) =>
    errors[name] && (
      <p id={errorId(name)} className="text-sm text-destructive">
        {errors[name]?.message}
      </p>
    )

  return (
    <form
      noValidate
      aria-label="Search films"
      onSubmit={handleSubmit((values) => onSubmit(values))}
      className="flex flex-col gap-4 rounded-lg border bg-surface/80 p-4"
    >
      {isSubmitted && problems.length > 0 && (
        <div role="alert" className="rounded-md border border-destructive p-3">
          <p className="font-bold text-destructive">
            Fix {problems.length === 1 ? '1 problem' : `${problems.length} problems`} to search
          </p>
          <ul className="mt-1 list-disc pl-5">
            {problems.map((p) => (
              <li key={p.name}>
                <a href={`#${fieldId(p.name)}`} className="text-destructive underline">
                  {p.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={fieldId('q')}>Title, director or producer</Label>
          <Input
            id={fieldId('q')}
            type="search"
            autoComplete="off"
            className="h-11"
            {...register('q')}
            {...describedBy('q')}
          />
          {fieldError('q')}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={fieldId('from')}>Released from</Label>
          <Input
            id={fieldId('from')}
            inputMode="numeric"
            autoComplete="off"
            placeholder="1977"
            className="h-11"
            {...register('from')}
            {...describedBy('from')}
          />
          {fieldError('from')}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={fieldId('to')}>Released to</Label>
          <Input
            id={fieldId('to')}
            inputMode="numeric"
            autoComplete="off"
            placeholder={String(currentYear)}
            className="h-11"
            {...register('to')}
            {...describedBy('to')}
          />
          {fieldError('to')}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={fieldId('sort')}>Order</Label>
          <NativeSelect
            id={fieldId('sort')}
            className="w-full [&_select]:h-11"
            {...register('sort')}
          >
            <NativeSelectOption value="episode">Episode order</NativeSelectOption>
            <NativeSelectOption value="release">Release order</NativeSelectOption>
          </NativeSelect>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="lg" className="h-11 px-6 font-bold">
          Search
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-11 px-6"
          onClick={() => {
            reset(defaultFilmFilters)
            onReset()
          }}
        >
          Reset
        </Button>
      </div>
    </form>
  )
}
