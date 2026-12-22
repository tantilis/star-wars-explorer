// Global test setup for Vitest: adds jest-dom matchers (toBeInTheDocument, ...).
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => cleanup())
