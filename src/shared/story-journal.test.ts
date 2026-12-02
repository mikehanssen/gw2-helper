import { describe, expect, it } from 'vitest'
import { PERSONAL_STORY_SEASON_ID, buildStoryJournal, storyProgress } from '@shared/story-journal.ts'
import type { StoryJournalInput } from '@shared/story-journal.ts'

const HOT_SEASON = 'hot-season'

function input(overrides: Partial<StoryJournalInput> = {}): StoryJournalInput {
  return {
    seasons: [
      { id: HOT_SEASON, name: 'Heart of Thorns', order: 4 },
      { id: PERSONAL_STORY_SEASON_ID, name: 'My Story', order: 1 }
    ],
    stories: [
      { id: 10, season: PERSONAL_STORY_SEASON_ID, name: 'My Story', timeline: '1325 AE', order: 0, races: ['Sylvari'] },
      { id: 11, season: PERSONAL_STORY_SEASON_ID, name: 'Charr Story', timeline: '1325 AE', order: 0, races: ['Charr'] },
      { id: 12, season: PERSONAL_STORY_SEASON_ID, name: 'Order of Whispers', timeline: '1325 AE', order: 1 },
      { id: 20, season: HOT_SEASON, name: '2. Prologue', timeline: '1328 AE', order: 2 },
      { id: 21, season: HOT_SEASON, name: '1. Intro', timeline: '1328 AE', order: 1 }
    ],
    quests: [
      { id: 101, name: 'Awakening', story: 10 },
      { id: 100, name: 'Fighting the Nightmare', story: 10 },
      { id: 102, name: 'Untaken Branch', story: 10 },
      { id: 110, name: 'Charr Quest', story: 11 },
      { id: 120, name: 'Setting the Stage', story: 12 },
      { id: 200, name: 'Second', story: 20 },
      { id: 210, name: 'First', story: 21 }
    ],
    completedQuestIds: [100, 101, 101, 210],
    race: 'Sylvari',
    ...overrides
  }
}

describe('buildStoryJournal', () => {
  it('test_build_seasonsAndStories_sortedByOrder', () => {
    const journal = buildStoryJournal(input())

    expect(journal.map((season) => season.name)).toEqual(['My Story', 'Heart of Thorns'])
    expect(journal[1]?.stories.map((story) => story.name)).toEqual(['1. Intro', '2. Prologue'])
  })

  it('test_build_personalStory_onlyCompletedQuestsForOwnRace', () => {
    const [personal] = buildStoryJournal(input())

    expect(personal?.stories).toEqual([
      {
        id: 10,
        name: 'My Story',
        timeline: '1325 AE',
        quests: [
          { id: 100, name: 'Fighting the Nightmare', isCompleted: true },
          { id: 101, name: 'Awakening', isCompleted: true }
        ]
      }
    ])
  })

  it('test_build_otherSeasons_keepIncompleteQuests', () => {
    const hot = buildStoryJournal(input())[1]

    expect(hot?.stories[1]?.quests).toEqual([{ id: 200, name: 'Second', isCompleted: false }])
  })

  it('test_build_nothingCompleted_dropsPersonalSeason', () => {
    expect(buildStoryJournal(input({ completedQuestIds: [] })).map((season) => season.name)).toEqual([
      'Heart of Thorns'
    ])
  })
})

describe('storyProgress', () => {
  it('test_storyProgress_mixedQuests_countsCompleted', () => {
    const hot = buildStoryJournal(input())[1]

    expect(hot && storyProgress(hot)).toEqual({ completed: 1, total: 2 })
  })
})
