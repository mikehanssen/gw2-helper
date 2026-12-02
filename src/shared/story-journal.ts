import type { StorySeasonEntry } from '@shared/characters.ts'

/**
 * The personal story branches on biography and choices, and the API cannot tell which branch a
 * character is on, so in this season only completed quests are shown.
 */
export const PERSONAL_STORY_SEASON_ID = '215AAA0F-CDAC-4F93-86DA-C155A99B5784'

export interface StorySeasonDefinition {
  id: string
  name: string
  order: number
}

export interface StoryDefinition {
  id: number
  season: string
  name: string
  timeline: string
  order: number
  races?: readonly string[]
}

export interface QuestDefinition {
  id: number
  name: string
  story: number
}

export interface StoryJournalInput {
  seasons: readonly StorySeasonDefinition[]
  stories: readonly StoryDefinition[]
  quests: readonly QuestDefinition[]
  completedQuestIds: readonly number[]
  race: string
}

function isAvailableTo(story: Readonly<StoryDefinition>, race: string): boolean {
  return !story.races || story.races.length === 0 || story.races.includes(race)
}

/** Seasons → stories → quests in journal order, each quest marked completed or not; empty groups are dropped. */
export function buildStoryJournal(input: Readonly<StoryJournalInput>): StorySeasonEntry[] {
  const completed = new Set(input.completedQuestIds)
  const questsByStory = new Map<number, QuestDefinition[]>()
  for (const quest of [...input.quests].sort((a, b) => a.id - b.id)) {
    questsByStory.set(quest.story, [...(questsByStory.get(quest.story) ?? []), quest])
  }

  return [...input.seasons]
    .sort((a, b) => a.order - b.order)
    .map((season) => {
      const isPersonalStory = season.id === PERSONAL_STORY_SEASON_ID
      const stories = input.stories
        .filter((story) => story.season === season.id && isAvailableTo(story, input.race))
        .sort((a, b) => a.order - b.order)
        .map((story) => ({
          id: story.id,
          name: story.name,
          timeline: story.timeline,
          quests: (questsByStory.get(story.id) ?? [])
            .map((quest) => ({ id: quest.id, name: quest.name, isCompleted: completed.has(quest.id) }))
            .filter((quest) => !isPersonalStory || quest.isCompleted)
        }))
        .filter((story) => story.quests.length > 0)
      return { id: season.id, name: season.name, stories }
    })
    .filter((season) => season.stories.length > 0)
}

export function storyProgress(season: Readonly<StorySeasonEntry>): { completed: number; total: number } {
  const quests = season.stories.flatMap((story) => story.quests)
  return { completed: quests.filter((quest) => quest.isCompleted).length, total: quests.length }
}
