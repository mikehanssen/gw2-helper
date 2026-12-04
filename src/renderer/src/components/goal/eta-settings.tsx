import { useState } from 'react'
import type { FormEvent } from 'react'
import { ETA_RESOURCES, rateUnit } from '@shared/legendary/eta/catalog.ts'
import type { EtaResource } from '@shared/legendary/eta/catalog.ts'
import { LEGENDARY_SETS } from '@shared/legendary/sets/index.ts'
import { LEGENDARY_TRINKETS } from '@shared/legendary/trinkets/index.ts'
import { COPPER_PER_GOLD, MAX_PLAY_HOURS_PER_WEEK } from '@shared/legendary/tracker-types.ts'
import type { EtaSettings, GoalId } from '@shared/legendary/tracker-types.ts'

/** Resources with a rate the user can meaningfully set (weekly caps and farm rates). */
const OVERRIDABLE = ETA_RESOURCES.filter((resource) => rateUnit(resource.gate) !== null)

interface EtaSettingsProps {
  settings: EtaSettings
  priority: GoalId
  /** Rate currently used per resource when no override is set (observed or default). */
  currentRates: Readonly<Record<string, number>>
  onSave: (settings: EtaSettings) => void
  onPriorityChange: (goalId: GoalId) => void
}

function defaultRate(resource: EtaResource): number {
  switch (resource.gate.kind) {
    case 'weeklyCap':
      return resource.gate.perWeek
    case 'farm':
      return resource.gate.unitsPerHour
    default:
      return 0
  }
}

function toDraft(settings: EtaSettings): Record<string, string> {
  return {
    playHoursPerWeek: String(settings.playHoursPerWeek),
    goldPerHour: String(settings.goldPerHourCopper / COPPER_PER_GOLD),
    ...Object.fromEntries(Object.entries(settings.rateOverrides).map(([id, rate]) => [`rate:${id}`, String(rate)]))
  }
}

function parsePositive(value: string | undefined): number | null {
  const parsed = Number(value)
  return value?.trim() && Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

export function EtaSettingsForm({ settings, priority, currentRates, onSave, onPriorityChange }: Readonly<EtaSettingsProps>) {
  const [draft, setDraft] = useState<Record<string, string>>(() => toDraft(settings))
  const [formError, setFormError] = useState<string | null>(null)

  const update = (key: string, value: string) => setDraft((current) => ({ ...current, [key]: value }))

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const playHoursPerWeek = parsePositive(draft['playHoursPerWeek'])
    const goldPerHour = parsePositive(draft['goldPerHour'])
    if (playHoursPerWeek === null || playHoursPerWeek > MAX_PLAY_HOURS_PER_WEEK || goldPerHour === null) {
      setFormError(`Play hours (up to ${MAX_PLAY_HOURS_PER_WEEK}) and gold per hour must be positive numbers.`)
      return
    }
    const rateOverrides = Object.fromEntries(
      OVERRIDABLE.flatMap((resource) => {
        const rate = parsePositive(draft[`rate:${resource.id}`])
        return rate === null ? [] : [[resource.id, rate]]
      })
    )
    setFormError(null)
    onSave({ playHoursPerWeek, goldPerHourCopper: goldPerHour * COPPER_PER_GOLD, rateOverrides })
  }

  return (
    <form className="eta-settings-form" onSubmit={handleSubmit}>
      <label>
        Play hours per week
        <input
          type="number"
          min="1"
          max={MAX_PLAY_HOURS_PER_WEEK}
          step="0.5"
          value={draft['playHoursPerWeek'] ?? ''}
          onChange={(event) => update('playHoursPerWeek', event.target.value)}
        />
      </label>
      <label>
        Gold per hour
        <input
          type="number"
          min="1"
          step="1"
          value={draft['goldPerHour'] ?? ''}
          onChange={(event) => update('goldPerHour', event.target.value)}
        />
      </label>
      <label>
        Shared materials go to
        <select value={priority} onChange={(event) => onPriorityChange(event.target.value as GoalId)}>
          <optgroup label="Legendary armor">
            {LEGENDARY_SETS.map((set) => (
              <option key={set.id} value={set.id}>
                {set.title} first
              </option>
            ))}
          </optgroup>
          <optgroup label="Legendary trinkets">
            {LEGENDARY_TRINKETS.map((trinket) => (
              <option key={trinket.id} value={trinket.id}>
                {trinket.title} first
              </option>
            ))}
          </optgroup>
        </select>
      </label>

      <fieldset className="eta-rates">
        <legend>Your rates (leave empty to use the observed or default rate)</legend>
        {OVERRIDABLE.map((resource) => (
          <label key={resource.id}>
            <span>
              {resource.label} <span className="muted">({rateUnit(resource.gate)})</span>
            </span>
            <input
              type="number"
              min="0"
              step="any"
              placeholder={(currentRates[resource.id] ?? defaultRate(resource)).toLocaleString(undefined, {
                maximumFractionDigits: 1
              })}
              value={draft[`rate:${resource.id}`] ?? ''}
              onChange={(event) => update(`rate:${resource.id}`, event.target.value)}
            />
          </label>
        ))}
      </fieldset>

      {formError && <p className="error-text" role="alert">{formError}</p>}
      <button type="submit" className="btn btn--primary">
        Save settings
      </button>
    </form>
  )
}
