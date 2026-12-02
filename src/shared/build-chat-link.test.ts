import { describe, expect, it } from 'vitest'
import { encodeBuildChatLink, legendCode, traitChoices } from '@shared/build-chat-link.ts'

/** Necromancer code from gw2efficiency (screenshot in chars/), decoded by hand to build the input below. */
const KNOWN_NECROMANCER_CODE = '[&DQg1KTIlTC+HHYcddQF1AY4djh1VHVUdlQCVAAAAAAAAAAAAAAAAAAAAAAAAAAA=]'

describe('build chat link', () => {
  it('test_encodeBuildChatLink_knownNecromancerBuild_matchesGameCode', () => {
    const skills = { heal: 7559, utilities: [373, 7566, 7509], elite: 149 }

    const code = encodeBuildChatLink({
      professionCode: 8,
      specializations: [
        { id: 53, traitChoices: [1, 2, 2] },
        { id: 50, traitChoices: [1, 1, 2] },
        { id: 76, traitChoices: [3, 3, 2] }
      ],
      terrestrialSkills: skills,
      aquaticSkills: skills
    })

    expect(code).toBe(KNOWN_NECROMANCER_CODE)
  })

  it('test_encodeBuildChatLink_emptyBuild_keepsFixedLength', () => {
    const empty = { heal: 0, utilities: [], elite: 0 }

    const code = encodeBuildChatLink({
      professionCode: 1,
      specializations: [],
      terrestrialSkills: empty,
      aquaticSkills: empty
    })

    expect(atob(code.slice(2, -1))).toHaveLength(47)
    expect(code.startsWith('[&DQE')).toBe(true)
  })

  it('test_encodeBuildChatLink_rangerPets_writesProfessionBytes', () => {
    const empty = { heal: 0, utilities: [], elite: 0 }

    const code = encodeBuildChatLink({
      professionCode: 4,
      specializations: [],
      terrestrialSkills: empty,
      aquaticSkills: empty,
      pets: [59, 17, 21, 22]
    })

    const bytes = Array.from(atob(code.slice(2, -1)), (char) => char.charCodeAt(0))
    expect(bytes.slice(28, 32)).toEqual([59, 17, 21, 22])
  })

  it('test_traitChoices_selectedTraits_returnsPositionPerTier', () => {
    const major = [11, 12, 13, 21, 22, 23, 31, 32, 33]

    expect(traitChoices(major, [12, 23, 31])).toEqual([2, 3, 1])
  })

  it('test_traitChoices_missingSelections_returnsZero', () => {
    expect(traitChoices([11, 12, 13], [null, 99])).toEqual([0, 0, 0])
  })

  it('test_legendCode_validAndInvalidIds_parsesNumber', () => {
    expect(legendCode('Legend7')).toBe(7)
    expect(legendCode(null)).toBe(0)
    expect(legendCode('Glint')).toBe(0)
  })
})
