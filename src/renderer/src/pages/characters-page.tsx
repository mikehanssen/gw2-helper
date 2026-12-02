import { useMemo, useState } from 'react'
import { ArrowDownUp, RefreshCw } from 'lucide-react'
import { CharacterCard } from '@renderer/components/characters/character-card.tsx'
import { useCharacterOverview, useMapCompletion } from '@renderer/components/characters/use-characters.ts'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useSession } from '@renderer/session/session-context.tsx'
import { CHARACTER_SORT_KEYS, filterByProfession, professionsOf, sortCharacters } from '@shared/characters.ts'
import type { CharacterSortKey } from '@shared/characters.ts'
import { giftOfExplorationPercent } from '@shared/map-completion-maps.ts'

const SKELETON_CARDS = 4
const SKELETON_HEIGHT = 180
const ALL_PROFESSIONS = ''

const SORT_LABELS: Readonly<Record<CharacterSortKey, string>> = {
  playtime: 'Playtime',
  level: 'Level',
  name: 'Name',
  'last-login': 'Last login',
  age: 'Age',
  deaths: 'Deaths'
}

function isSortKey(value: string): value is CharacterSortKey {
  return (CHARACTER_SORT_KEYS as readonly string[]).includes(value)
}

function CharactersView({ accountId }: Readonly<{ accountId: string }>) {
  const { data: overview, isLoading, error, refresh } = useCharacterOverview(accountId)
  const { completion } = useMapCompletion(accountId)
  const { navigate } = useNavigation()
  const now = useNow()
  const [sortKey, setSortKey] = useState<CharacterSortKey>('playtime')
  const [isReversed, setIsReversed] = useState(false)
  const [profession, setProfession] = useState(ALL_PROFESSIONS)

  const characters = overview?.characters ?? []
  const professions = useMemo(() => professionsOf(characters), [characters])
  const visible = useMemo(
    () =>
      sortCharacters(filterByProfession(characters, profession === ALL_PROFESSIONS ? null : profession), sortKey, isReversed),
    [characters, profession, sortKey, isReversed]
  )

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Characters</h1>
          <p className="muted" aria-live="polite">
            {overview
              ? `${characters.length} characters · updated ${relativeTime(new Date(overview.fetchedAt), now)}`
              : 'Loading your characters…'}
          </p>
        </div>
        <button type="button" className="btn btn--secondary" onClick={refresh} disabled={isLoading}>
          <RefreshCw size={16} strokeWidth={2} aria-hidden="true" className={isLoading ? 'spin' : undefined} />
          {isLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      <div className="materials-toolbar">
        <label className="character-filter">
          <span className="small muted">Order by</span>
          <select
            value={sortKey}
            onChange={(event) => {
              if (isSortKey(event.target.value)) setSortKey(event.target.value)
            }}
          >
            {CHARACTER_SORT_KEYS.map((key) => (
              <option key={key} value={key}>
                {SORT_LABELS[key]}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="icon-button"
          aria-pressed={isReversed}
          aria-label="Reverse order"
          title="Reverse order"
          onClick={() => setIsReversed((current) => !current)}
        >
          <ArrowDownUp size={16} strokeWidth={2} aria-hidden="true" />
        </button>
        <label className="character-filter">
          <span className="small muted">Profession</span>
          <select value={profession} onChange={(event) => setProfession(event.target.value)}>
            <option value={ALL_PROFESSIONS}>Any</option>
            {professions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && (
        <p className="error-text" role="alert">
          Could not load your characters: {error}
          {overview ? ' Showing the last loaded results.' : ''}
        </p>
      )}

      {!overview && isLoading && <Skeleton count={SKELETON_CARDS} height={SKELETON_HEIGHT} />}

      {overview && visible.length === 0 && <p className="muted">No characters to show.</p>}

      {visible.length > 0 && (
        <ul className="character-list">
          {visible.map((character) => (
            <CharacterCard
              key={character.name}
              character={character}
              giftOfExplorationPercent={completion ? giftOfExplorationPercent(completion[character.name] ?? []) : null}
              now={now}
              onOpen={() => navigate({ name: 'characters', characterName: character.name })}
            />
          ))}
        </ul>
      )}
    </div>
  )
}

export function CharactersPage() {
  const { activeAccount } = useSession()
  if (!activeAccount) return null
  return <CharactersView accountId={activeAccount.id} />
}
