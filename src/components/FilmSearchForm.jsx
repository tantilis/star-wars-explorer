// The films page's search form (react-hook-form + zod).
//
// Accessibility follows the GOV.UK / USWDS error pattern: every control has a
// visible label; after a failed submit each invalid field gets aria-invalid and
// its message (linked with aria-describedby), an error summary is announced
// (role="alert") with links to the fields, and focus moves to the first
// invalid field.
//
// Layer: components. Rendered by pages/FilmsPage.jsx, which owns the filters
// (they live in the URL) and remounts this form with a new `key` whenever the
// URL changes. The validation rules come from domain/filmFilters.js, so this
// file only wires them to the UI (single responsibility).
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { createFilmFiltersSchema, defaultFilmFilters } from '@/domain/filmFilters'

/** Field order: the error summary lists problems in the order the fields appear. */
/** @type {Array<'q' | 'from' | 'to' | 'sort'>} */
const FIELDS = ['q', 'from', 'to', 'sort']
// Stable ids: the label's htmlFor, the summary's #links and aria-describedby
// all point at these.
const fieldId = (name) => `film-search-${name}`
const errorId = (name) => `film-search-${name}-error`

/**
 * The search form. It only collects and validates input; what a search does is
 * up to the caller.
 * @param {{ initial: import('@/domain/filmFilters').FilmFilters, currentYear: number, onSubmit: (filters: import('@/domain/filmFilters').FilmFilters) => void, onReset: () => void }} props
 *   initial: the values to show; when they change (the URL changed: Back,
 *   Forward, Reset) the fields are reset to them.
 *   currentYear: the latest year allowed in the year fields.
 *   onSubmit: called with the validated, trimmed values; never called while a field is invalid.
 *   onReset: called after the fields are cleared back to the defaults.
 */
export function FilmSearchForm({ initial, currentYear, onSubmit, onReset }) {
  // useState with an initializer function: builds the zod schema once per mount
  // instead of on every render (the setter is not needed).
  const [schema] = useState(() => createFilmFiltersSchema(currentYear))
  // useForm keeps the field values in the DOM inputs themselves (uncontrolled,
  // unlike a "controlled" input whose value lives in React state), so typing
  // doesn't re-render the component; it reads them on submit.
  // Close to an Angular reactive FormGroup with validators.
  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors, isSubmitted },
  } = useForm({
    // zodResolver runs the zod schema as the form's validator: zod issues
    // become `errors[field].message`, and the parsed (trimmed) values are what
    // handleSubmit passes on.
    resolver: zodResolver(schema),
    // `values` (not defaultValues) is reactive: whenever `initial` holds
    // different values (compared deeply), the form resets to them, so it
    // follows the URL without being remounted.
    values: initial,
    // Validate on submit first, then re-check as the user corrects a field.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    // After a failed submit, focus the first invalid field (in registration order).
    shouldFocusError: true,
  })

  // The current errors as a list in field order, for the summary.
  const problems = FIELDS.flatMap((name) => {
    const message = errors[name]?.message
    return message ? [{ name, message }] : []
  })

  // Props tying a control to its error message, if it has one.
  // aria-invalid makes screen readers say "invalid entry"; aria-describedby
  // makes them read the message after the label. Spread onto the control below.
  const describedBy = (name) =>
    errors[name]
      ? { 'aria-invalid': true, 'aria-describedby': errorId(name) }
      : { 'aria-invalid': false }

  // The message under a field. `cond && <X/>` renders nothing when cond is falsy.
  const fieldError = (name) =>
    errors[name] && (
      <p id={errorId(name)} className="text-sm text-destructive">
        {errors[name]?.message}
      </p>
    )

  return (
    // noValidate: turn off the browser's own validation bubbles; zod does the
    // checking and the messages are rendered accessibly in the page.
    // handleSubmit validates first and calls the callback only when every field passes.
    <form
      noValidate
      aria-label="Search films"
      onSubmit={handleSubmit((values) => onSubmit(values))}
      className="flex flex-col gap-4 rounded-lg border bg-surface/80 p-4"
    >
      {/* Error summary: shown only after a submit attempt. role="alert" makes
          screen readers read it out as soon as it appears; each entry is a
          link to its field's id. */}
      {isSubmitted && problems.length > 0 && (
        <div role="alert" className="rounded-md border border-destructive p-3">
          <p className="font-bold text-destructive">
            Fix {problems.length === 1 ? '1 problem' : `${problems.length} problems`} to search
          </p>
          <ul className="mt-1 list-disc pl-5">
            {/* key: React's identity for each list item, used to match items
                between renders (like trackBy in Angular's *ngFor). */}
            {problems.map((p) => (
              <li key={p.name}>
                {/* The href keeps it a real link, but following the #fragment
                    would add a history entry; focus the field directly instead. */}
                <a
                  href={`#${fieldId(p.name)}`}
                  className="text-destructive underline"
                  onClick={(event) => {
                    event.preventDefault()
                    setFocus(p.name)
                  }}
                >
                  {p.message}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="flex flex-col gap-1.5">
          {/* htmlFor is JSX's name for the label's `for` attribute. */}
          <Label htmlFor={fieldId('q')}>Title, director or producer</Label>
          {/* register('q') returns name, ref, onChange and onBlur; spreading
              them connects this input to the form (like formControlName). */}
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
          {/* A text input with a numeric keypad on phones. type="number" is
              avoided: it accepts "1e3" and reports an empty value for text it
              can't parse, so the year rule couldn't explain the mistake. */}
          <Input
            id={fieldId('from')}
            inputMode="numeric"
            autoComplete="off"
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
            className="h-11"
            {...register('to')}
            {...describedBy('to')}
          />
          {fieldError('to')}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={fieldId('sort')}>Order</Label>
          {/* No error wiring: the select only offers the two valid values. */}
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
        {/* type="button" so Reset doesn't submit the form. It clears the fields
            here, then lets the page clear the URL. */}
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
