// All films, cached for the session.
import { useQuery } from '@tanstack/react-query'
import { useSwapiClient } from '@/api/SwapiClientContext'
import type { ApiError } from '@/api/errors'
import type { Film } from '@/domain/types'
import { queryKeys } from './queryKeys'

export interface FilmsResult {
  films: Film[] | undefined
  isLoading: boolean
  error: ApiError | null
  retry: () => void
}

export function useFilms(): FilmsResult {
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
