import type { MapCompletionResource } from '@renderer/components/characters/use-characters.ts'
import { MAP_COMPLETION_GROUPS, completionSummary } from '@shared/map-completion-maps.ts'
import type { CompletionGroup } from '@shared/map-completion-maps.ts'

interface GroupProps {
  group: CompletionGroup
  completed: ReadonlySet<number>
  completedIds: readonly number[]
  onToggle: (mapId: number, isCompleted: boolean) => void
}

function CompletionGroupSection({ group, completed, completedIds, onToggle }: Readonly<GroupProps>) {
  const summary = completionSummary(group, completedIds)
  const headingId = `map-group-${group.id}`
  return (
    <section aria-labelledby={headingId} className="map-group card">
      <div className="map-group-head">
        <h3 id={headingId}>{group.name}</h3>
        {group.grantsGiftOfExploration && <span className="faint small">Grants Gift of Exploration</span>}
        <span className="small">
          {summary.completed} / {summary.total} ({Math.round(summary.percent)}%)
        </span>
      </div>
      <div className="map-regions">
        {group.regions.map((region) => (
          <fieldset key={region.name} className="map-region">
            {group.regions.length > 1 && <legend className="map-region-name">{region.name}</legend>}
            {region.maps.map((map) => (
              <label key={map.id} className="map-check">
                <input
                  type="checkbox"
                  checked={completed.has(map.id)}
                  onChange={(event) => onToggle(map.id, event.target.checked)}
                />
                {map.name}
              </label>
            ))}
          </fieldset>
        ))}
      </div>
    </section>
  )
}

interface MapCompletionSectionProps {
  characterName: string
  mapCompletion: MapCompletionResource
}

export function MapCompletionSection({ characterName, mapCompletion }: Readonly<MapCompletionSectionProps>) {
  const completedIds = mapCompletion.completion?.[characterName] ?? []
  const completed = new Set(completedIds)
  const onToggle = (mapId: number, isCompleted: boolean) =>
    mapCompletion.setCompleted(characterName, mapId, isCompleted)

  return (
    <div className="character-section">
      <p className="faint small">
        The API doesn’t include map completion, so tick maps off here as you complete them. Ticks are saved on this
        computer.
      </p>
      {mapCompletion.error && (
        <p className="error-text" role="alert">
          {mapCompletion.error}
        </p>
      )}
      {MAP_COMPLETION_GROUPS.map((group) => (
        <CompletionGroupSection
          key={group.id}
          group={group}
          completed={completed}
          completedIds={completedIds}
          onToggle={onToggle}
        />
      ))}
    </div>
  )
}
