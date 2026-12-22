// An in-memory SwapiClient for hook and component tests. Because hooks only
// depend on the SwapiClient interface, a test can swap the HTTP client for
// this one without touching any production code (dependency inversion).

import { ApiError } from '@/api/errors'
import { idFromUrl, kindFromUrl } from '@/domain/ids'
import { films, fixture } from './fixtures'

export class FakeSwapiClient {
  /** Every call made, e.g. "getFilms" or "people/1", so tests can count requests. */
  calls = []
  /** URLs ("films" or "people/1") that should fail, with the error to throw. */
  failures = new Map()

  async getFilms() {
    this.calls.push('films')
    const failure = this.failures.get('films')
    if (failure) throw failure
    return films
  }

  async getResource(kind, id) {
    const key = `${kind}/${id}`
    this.calls.push(key)
    const failure = this.failures.get(key)
    if (failure) throw failure
    const record = fixture(kind, id)
    if (!record) throw new ApiError('http', key, 404)
    return record
  }

  async getByUrl(url) {
    const kind = kindFromUrl(url)
    if (!kind) throw new ApiError('http', url, 404)
    return this.getResource(kind, idFromUrl(url))
  }
}
