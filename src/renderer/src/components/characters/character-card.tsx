import { CharacterIdentity } from '@renderer/components/characters/character-identity.tsx'
import {
  deathsPerHour,
  formatPlaytime,
  formatTimeSpan,
  nextBirthday,
  playtimePerDay
} from '@shared/characters.ts'
import type { CharacterSummary } from '@shared/characters.ts'

const SECONDS_PER_MINUTE = 60

interface CharacterCardProps {
  character: CharacterSummary
  /** Null until the hand-ticked map completion has loaded. */
  giftOfExplorationPercent: number | null
  now: Date
  onOpen: () => void
}

function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString(undefined, {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
}

function perDayLabel(seconds: number): string {
  const total = Math.round(seconds)
  return `${Math.floor(total / SECONDS_PER_MINUTE)}m ${total % SECONDS_PER_MINUTE}s per day`
}

function Stat({ label, value, detail }: Readonly<{ label: string; value: string; detail?: string }>) {
  return (
    <div className="character-stat">
      <dt>{label}</dt>
      <dd>
        {value}
        {detail && <span className="character-stat-detail">{detail}</span>}
      </dd>
    </div>
  )
}

export function CharacterCard({ character, giftOfExplorationPercent, now, onOpen }: Readonly<CharacterCardProps>) {
  const birthday = nextBirthday(character.created, now)
  const lastLogin = new Date(character.lastModified)
  const created = new Date(character.created)

  return (
    <li className="character-card card">
      <button type="button" className="character-card-open" onClick={onOpen} aria-label={`Open ${character.name}`}>
        <CharacterIdentity character={character} />
      </button>

      {character.crafting.length > 0 && (
        <ul className="character-crafting" aria-label="Crafting disciplines">
          {character.crafting.map((entry) => (
            <li key={entry.discipline} className={entry.isActive ? undefined : 'faint'}>
              {entry.discipline}: {entry.rating}
            </li>
          ))}
        </ul>
      )}

      <dl className="character-stats">
        <Stat
          label="Playtime"
          value={formatPlaytime(character.playtimeSeconds)}
          detail={perDayLabel(playtimePerDay(character.playtimeSeconds, character.created, now))}
        />
        <Stat
          label="Gift of Exploration"
          value={giftOfExplorationPercent === null ? '—' : `${Math.round(giftOfExplorationPercent)}%`}
          detail="ticked by hand"
        />
        <Stat
          label="Deaths"
          value={character.deaths.toLocaleString()}
          detail={`${deathsPerHour(character.deaths, character.playtimeSeconds).toFixed(2)} per hour`}
        />
        <Stat
          label="Last login"
          value={Number.isNaN(lastLogin.getTime()) ? '—' : `${formatTimeSpan(now.getTime() - lastLogin.getTime())} ago`}
          detail={formatDateTime(character.lastModified)}
        />
        <Stat
          label="Created"
          value={Number.isNaN(created.getTime()) ? '—' : `${formatTimeSpan(now.getTime() - created.getTime())} ago`}
          detail={formatDateTime(character.created)}
        />
        <Stat
          label="Next birthday"
          value={birthday ? `in ${formatTimeSpan(birthday.getTime() - now.getTime())}` : '—'}
          detail={birthday ? formatDateTime(birthday.toISOString()) : undefined}
        />
        <Stat label="Inventory slots" value={`${character.inventorySlots.used} / ${character.inventorySlots.total}`} />
        <Stat label="Bag slots" value={`${character.bagSlots.used} / ${character.bagSlots.total}`} />
        <Stat
          label="Templates"
          value={`${character.equipmentTabsUnlocked} equipment · ${character.buildTabsUnlocked} build`}
        />
      </dl>
    </li>
  )
}
