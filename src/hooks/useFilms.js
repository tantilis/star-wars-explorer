// All films, cached for the session.
import { useQuery } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import { queryKeys } from './queryKeys'

/**
 * @typedef {object} FilmsResult
 * @property {import('@/domain/types').Film[] | undefined} films undefined until loaded
 * @property {boolean} isLoading true until the first answer arrives
 * @property {import('@/api/errors').ApiError | null} error
 * @property {() => void} retry fetch again (e.g. from an error panel)
 */

/** @returns {FilmsResult} */
export function useFilms() {
  const client = useSwapiClient()
  const query = useQuery({
    queryKey: queryKeys.films(),
    queryFn: ({ signal }) => client.getFilms(signal),
  })
  return {
    films: query.data,
    isLoading: query.isPending,
    error: query.error,
    retry: () => void query.refetch(),
  }
}
