import { AURORA } from '@shared/legendary/trinkets/aurora.ts'
import { COALESCENCE } from '@shared/legendary/trinkets/coalescence.ts'
import { CONFLUX } from '@shared/legendary/trinkets/conflux.ts'
import { ENDLESS_SUMMER } from '@shared/legendary/trinkets/endless-summer.ts'
import { PRISMATIC_CHAMPIONS_REGALIA } from '@shared/legendary/trinkets/prismatic-champions-regalia.ts'
import { STELLA_RADIANS } from '@shared/legendary/trinkets/stella-radians.ts'
import { STRIFE_UNENDING } from '@shared/legendary/trinkets/strife-unending.ts'
import { TRANSCENDENCE } from '@shared/legendary/trinkets/transcendence.ts'
import { VISION } from '@shared/legendary/trinkets/vision.ts'
import type { LegendaryTrinket } from '@shared/legendary/tracker-types.ts'

/** In `TRINKET_IDS` order, which is also the sidebar order. */
export const LEGENDARY_TRINKETS: readonly LegendaryTrinket[] = [
  AURORA,
  VISION,
  COALESCENCE,
  CONFLUX,
  TRANSCENDENCE,
  PRISMATIC_CHAMPIONS_REGALIA,
  ENDLESS_SUMMER,
  STELLA_RADIANS,
  STRIFE_UNENDING
]
