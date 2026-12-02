import { CheckCircle2, Circle } from 'lucide-react'
import { useStoryJournal } from '@renderer/components/characters/use-characters.ts'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import type { BiographyChoice, StorySeasonEntry } from '@shared/characters.ts'
import { storyProgress } from '@shared/story-journal.ts'

const SKELETON_SEASONS = 3
const SKELETON_HEIGHT = 120

function Biography({ choices }: Readonly<{ choices: readonly BiographyChoice[] }>) {
  if (choices.length === 0) return null
  return (
    <section aria-labelledby="biography" className="story-biography">
      <h3 id="biography" className="section-label">
        Biography choices
      </h3>
      <dl>
        {choices.map((choice) => (
          <div key={`${choice.question}-${choice.answer}`}>
            <dt>{choice.answer}</dt>
            <dd className="muted">{choice.journal}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function Season({ season }: Readonly<{ season: StorySeasonEntry }>) {
  const { completed, total } = storyProgress(season)
  const headingId = `story-season-${season.id}`
  return (
    <section aria-labelledby={headingId} className="story-season card">
      <div className="story-season-head">
        <h3 id={headingId}>{season.name}</h3>
        <span className="faint small">
          {completed} / {total}
        </span>
      </div>
      {season.stories.map((story) => (
        <div key={story.id} className="story-entry">
          <h4>
            {story.name}
            {story.timeline && <span className="faint small"> ({story.timeline})</span>}
          </h4>
          <ol className="story-quests">
            {story.quests.map((quest) => (
              <li key={quest.id} className={quest.isCompleted ? 'story-quest story-quest--done' : 'story-quest'}>
                {quest.isCompleted ? (
                  <CheckCircle2 size={16} strokeWidth={2} aria-label="Completed" />
                ) : (
                  <Circle size={16} strokeWidth={2} aria-label="Not completed" />
                )}
                {quest.name}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </section>
  )
}

interface StorySectionProps {
  accountId: string
  characterName: string
  biography: readonly BiographyChoice[]
}

export function StorySection({ accountId, characterName, biography }: Readonly<StorySectionProps>) {
  const { data: journal, isLoading, error } = useStoryJournal(accountId, characterName, true)

  return (
    <div className="character-section">
      <Biography choices={biography} />
      <p className="faint small">
        The API sometimes doesn’t report a story as completed after you replay an episode. For My Story, only completed
        steps are listed, because the API doesn’t say which branch you took.
      </p>
      {error && (
        <p className="error-text" role="alert">
          Could not load the Story Journal: {error}
        </p>
      )}
      {!journal && isLoading && <Skeleton count={SKELETON_SEASONS} height={SKELETON_HEIGHT} />}
      {journal && journal.seasons.length === 0 && <p className="muted">No story progress yet.</p>}
      {journal?.seasons.map((season) => <Season key={season.id} season={season} />)}
    </div>
  )
}
