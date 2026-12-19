import type { Achievement, AchievementProgressEntry } from '@shared/achievements.ts'

export function buildAchievement(overrides: Partial<Achievement> = {}): Achievement {
  return {
    id: 1,
    name: 'Achievement',
    icon: null,
    description: '',
    requirement: '',
    lockedText: '',
    flags: [],
    tiers: [
      { count: 1, points: 5 },
      { count: 3, points: 5 }
    ],
    bits: [],
    rewards: [],
    pointCap: null,
    ...overrides
  }
}

export function buildEntry(overrides: Partial<AchievementProgressEntry> = {}): AchievementProgressEntry {
  return { id: 1, current: null, max: null, isDone: false, bits: [], repeated: 0, isUnlocked: true, ...overrides }
}
