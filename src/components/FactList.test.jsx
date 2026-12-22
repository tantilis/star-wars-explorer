import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { axeViolations } from '../../test/axe'
import { renderUi } from '../../test/renderUi'
import { FactList } from './FactList'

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
