import { describe, expect, it } from 'vitest'
import { fractalAtScale } from '@shared/fractal-scales.ts'

describe('fractalAtScale', () => {
  it('test_fractalAtScale_knownScales_returnsFractal', () => {
    expect(fractalAtScale(1)).toBe('Volcanic')
    expect(fractalAtScale(78)).toBe("Siren's Reef")
    expect(fractalAtScale(100)).toBe('Lonely Tower')
  })

  it('test_fractalAtScale_coversEveryScaleOnce', () => {
    const scales = Array.from({ length: 100 }, (_, index) => index + 1)

    expect(scales.filter((scale) => fractalAtScale(scale) === null)).toEqual([])
  })

  it('test_fractalAtScale_outOfRange_returnsNull', () => {
    expect(fractalAtScale(0)).toBeNull()
    expect(fractalAtScale(101)).toBeNull()
  })
})
