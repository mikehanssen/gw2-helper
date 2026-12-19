import { describe, expect, it } from 'vitest'
import { ETA_RESOURCES } from '@shared/legendary/eta/catalog.ts'
import { LEGENDARY_GOALS } from '@shared/legendary/goals.ts'

// Step and phase IDs are persisted (tracker state, notes), and the definitions were verified against the
// live API. Refactors of the definition builders must leave this output byte-identical.
describe('legendary goal definitions', () => {
  it('match_the_recorded_snapshot', () => {
    expect(JSON.stringify(LEGENDARY_GOALS, null, 1)).toMatchSnapshot()
  })

  it('keep_the_eta_catalog_unchanged', () => {
    expect(JSON.stringify(ETA_RESOURCES, null, 1)).toMatchSnapshot()
  })
})
