import { OBSIDIAN_SET } from '@shared/legendary/sets/obsidian.ts'
import { PERFECTED_ENVOY_SET } from '@shared/legendary/sets/perfected-envoy.ts'
import type { Check, LegendarySet, PiecePart, SetId } from '@shared/legendary/tracker-types.ts'
import { WEIGHTS } from '@shared/legendary/tracker-types.ts'

export const LEGENDARY_SETS: readonly LegendarySet[] = [OBSIDIAN_SET, PERFECTED_ENVOY_SET]

export function findSet(setId: SetId): LegendarySet {
  const set = LEGENDARY_SETS.find((candidate) => candidate.id === setId)
  if (!set) throw new Error(`Unknown legendary set ${setId}`)
  return set
}

const ALL_STEPS = LEGENDARY_SETS.flatMap((set) => set.phases.flatMap((phase) => phase.steps))

/** Step IDs the user may toggle by hand: manual steps plus API steps that can be skipped. IPC rejects any other key. */
export const MANUAL_STEP_IDS: ReadonlySet<string> = new Set(
  ALL_STEPS.filter((step) => step.check.kind === 'manual' || step.skip !== undefined).map((step) => step.id)
)

function pieceRecipeItemIds(part: PiecePart): number[] {
  return part.kind === 'slot-item'
    ? WEIGHTS.flatMap((weight) => Object.values(part.itemIds[weight]))
    : part.variants.map((variant) => variant.itemId)
}

export interface TrackedIds {
  items: ReadonlySet<number>
  currencies: ReadonlySet<number>
  achievements: ReadonlySet<number>
  masteries: ReadonlySet<number>
  recipes: ReadonlySet<number>
  legendaries: ReadonlySet<number>
}

function allChecks(sets: readonly LegendarySet[]): Check[] {
  return sets.flatMap((set) => [
    ...set.phases.flatMap((phase) => phase.steps.map((step) => step.check)),
    ...set.materials.map((material) => material.check)
  ])
}

/** Every GW2 ID the tracker reads, so the progress snapshot only carries what the UI needs. */
export function collectTrackedIds(sets: readonly LegendarySet[] = LEGENDARY_SETS): TrackedIds {
  const checks = allChecks(sets)
  const ofKind = <K extends Check['kind']>(kind: K) =>
    checks.filter((check): check is Extract<Check, { kind: K }> => check.kind === kind)

  return {
    items: new Set([
      ...ofKind('amount').flatMap((check) => check.items.map((source) => source.id)),
      ...sets.flatMap((set) => set.pieceRecipe.flatMap(pieceRecipeItemIds))
    ]),
    currencies: new Set(ofKind('amount').flatMap((check) => check.currencies.map((source) => source.id))),
    achievements: new Set(ofKind('achievement').flatMap((check) => check.ids)),
    masteries: new Set(ofKind('mastery').map((check) => check.masteryId)),
    recipes: new Set(ofKind('recipe').flatMap((check) => check.ids)),
    legendaries: new Set(
      sets.flatMap((set) => WEIGHTS.flatMap((weight) => Object.values(set.pieces[weight])))
    )
  }
}
