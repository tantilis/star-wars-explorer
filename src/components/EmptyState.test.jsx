import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { EmptyState } from './EmptyState'

describe('EmptyState', () => {
  it('shows a title and a hint', async () => {
    const { container } = renderUi(<EmptyState title="No films match" hint="Try another word." />)
    expect(screen.getByText('No films match')).toBeInTheDocument()
    expect(screen.getByText('Try another word.')).toBeInTheDocument()
    expect(await axeViolations(container)).toEqual([])
  })
})
