// Explains a failed request in plain words, with a retry when one can help.
import { AlertTriangle } from 'lucide-react'
import { ApiError } from '@/api/errors'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

/** What to tell the user for each kind of failure. */
function describeError(error) {
  if (!(error instanceof ApiError)) return 'Something went wrong while showing this page.'
  if (error.isNotFound) return 'Not found.'
  switch (error.kind) {
    case 'network':
    case 'timeout':
      return "We couldn't reach the Star Wars archives. Check your connection and try again."
    case 'parse':
      return 'The Star Wars archives sent unexpected data.'
    case 'http':
      return 'The Star Wars archives had a problem answering. Try again in a moment.'
  }
}

/** @param {{ title?: string, error: Error, onRetry?: () => void }} props */
export function ErrorPanel({ title = 'Something went wrong', error, onRetry }) {
  const notFound = error instanceof ApiError && error.isNotFound
  return (
    // role="alert" makes screen readers announce the error as soon as it appears.
    <Alert variant="destructive" role="alert" className="max-w-prose">
      <AlertTriangle aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>
        <p>{describeError(error)}</p>
        {onRetry && !notFound && (
          <Button
            variant="outline"
            size="lg"
            className="mt-3 bg-background text-foreground"
            onClick={onRetry}
          >
            Try again
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}
