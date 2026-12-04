import { MANUAL } from '@shared/legendary/check-builders.ts'
import { forgeStep } from '@shared/legendary/trinkets/shared-gifts.ts'
import { RETURN_TO_ACHIEVEMENTS, TRINKET_ACHIEVEMENT, TRINKET_ITEM } from '@shared/legendary/trinkets/trinket-ids.ts'
import type { LegendaryTrinket, Phase, Step } from '@shared/legendary/tracker-types.ts'

/** Return-to metas per season, in the order of `RETURN_TO_ACHIEVEMENTS`. */
const SEASONS = [
  { id: 'lws2', title: 'Living World Season 2', count: 4 },
  { id: 'lws3', title: 'Living World Season 3', count: 6 },
  { id: 'lws4', title: 'Living World Season 4', count: 6 },
  { id: 'icebrood', title: 'The Icebrood Saga', count: 7 }
] as const

function returnStep(entry: Readonly<{ name: string; id: number }>): Step {
  const slug = entry.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  return {
    id: `prismatic-champions-regalia.return.${slug}`,
    label: `Return to ${entry.name}`,
    check: { kind: 'achievement', ids: [entry.id] }
  }
}

function seasonPhases(): Phase[] {
  let offset = 0
  return SEASONS.map((season) => {
    const entries = RETURN_TO_ACHIEVEMENTS.slice(offset, offset + season.count)
    offset += season.count
    return { id: season.id, title: `Return to ${season.title}`, steps: entries.map(returnStep) }
  })
}

export const PRISMATIC_CHAMPIONS_REGALIA: LegendaryTrinket = {
  kind: 'trinket',
  id: 'prismatic-champions-regalia',
  title: "Prismatic Champion's Regalia",
  description: 'Amulet awarded for finishing the Return to meta achievements of Living World Seasons 2 to 5.',
  summary:
    "Legendary amulet rewarded by tier 4 of Seasons of the Dragons: every Return to meta of LWS2, LWS3, LWS4 and " +
    'The Icebrood Saga, plus End Conjecture.',
  expansion: 'Living World Seasons 2–5',
  itemId: TRINKET_ITEM.prismaticChampionsRegalia,
  trinketType: 'amulet',
  acquisition: { kind: 'achievement-reward', label: 'Seasons of the Dragons' },
  components: [],
  phases: [
    {
      id: 'access',
      title: 'Access',
      steps: [
        {
          id: 'prismatic-champions-regalia.access.seasons',
          label: 'Unlock Living World Seasons 2, 3, 4 and The Icebrood Saga',
          check: MANUAL
        }
      ]
    },
    ...seasonPhases(),
    {
      id: 'finale',
      title: 'Seasons of the Dragons',
      steps: [
        {
          id: 'prismatic-champions-regalia.finale.end-conjecture',
          label: 'End Conjecture',
          detail:
            'Return to Research → Studying Scarlet → Peer Review → Parallel Analysis → End Conjecture, then visit ' +
            'Taimi and Gorrik at the Eye of the North.',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.endConjecture] },
          wikiPath: 'End_Conjecture'
        },
        {
          id: 'prismatic-champions-regalia.finale.seasons',
          label: 'Seasons of the Dragons (24 / 24)',
          check: { kind: 'achievement', ids: [TRINKET_ACHIEVEMENT.seasonsOfTheDragons] },
          wikiPath: 'Seasons_of_the_Dragons'
        },
        forgeStep(
          'prismatic-champions-regalia',
          "Claim Prismatic Champion's Regalia",
          "Prismatic_Champion's_Regalia"
        )
      ]
    }
  ],
  materials: []
}
