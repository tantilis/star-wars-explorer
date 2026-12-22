// Component tests for the fact list. Layer: components.
// Rendered alone with renderUi: a MemoryRouter plus an in-memory FavoritesStore.
// No API fake is needed: components never fetch, so label/value pairs go in as props.
// axeViolations runs axe-core accessibility checks on the rendered output.
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { FactList } from './FactList'

// Facts render as <dt>/<dd> pairs in a description list.
describe('FactList', () => {
  it('renders facts as a description list', async () => {
    const { container } = renderUi(
      <FactList
        facts={[
          { label: 'Height', value: '172 cm' },
          { label: 'Mass', value: '77 kg' },
        ]}
      />,
    )
    expect(container.querySelector('dl')).not.toBeNull()
    expect(screen.getByText('Height').tagName).toBe('DT')
    expect(screen.getByText('172 cm').tagName).toBe('DD')
    expect(await axeViolations(container)).toEqual([])
  })
})
