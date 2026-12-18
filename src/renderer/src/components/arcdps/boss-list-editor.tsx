import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { FilterField } from '@renderer/components/ui/filter-field.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { normalizeSearchText } from '@shared/search-text.ts'
import { BOSS_CATEGORY_LABELS, buildCaptureRows, findBoss, isCaptured, setCaptured } from '@shared/arcdps/boss-catalog.ts'
import type { BossCaptureRow, CaptureState } from '@shared/arcdps/boss-catalog.ts'
import type { CapturedBossLists } from '@shared/arcdps/arcdps-status.ts'
import { parseSpeciesIds } from '@shared/arcdps/ini.ts'

type Scope = 'all' | 'captured'

const SCOPE_OPTIONS: readonly { value: Scope; label: string }[] = [
  { value: 'all', label: 'All bosses' },
  { value: 'captured', label: 'Captured' }
]

const STATE_LABELS: Readonly<Record<CaptureState, string>> = {
  default: 'arcdps default',
  added: 'Added',
  ignored: 'Ignored',
  off: 'Not captured'
}

const STATE_BADGE_CLASS: Readonly<Record<CaptureState, string>> = {
  default: 'badge',
  added: 'badge badge--accent',
  ignored: 'badge badge--warn',
  off: 'badge'
}

interface Draft {
  userIds: number[]
  ignoreIds: number[]
  customBossNames: Record<string, string>
}

interface BossListEditorProps {
  saved: CapturedBossLists
  isDisabled: boolean
  isSaving: boolean
  onSave: (lists: CapturedBossLists) => void
}

function hexId(id: number): string {
  return `0x${id.toString(16).toUpperCase()}`
}

function sameIds(a: readonly number[], b: readonly number[]): boolean {
  const sortedB = [...b].sort((x, y) => x - y)
  return a.length === b.length && [...a].sort((x, y) => x - y).every((id, index) => id === sortedB[index])
}

function groupRows(rows: readonly BossCaptureRow[]): { key: string; heading: string; rows: BossCaptureRow[] }[] {
  const groups = new Map<string, { key: string; heading: string; rows: BossCaptureRow[] }>()
  for (const row of rows) {
    const key = `${row.category ?? 'custom'}|${row.group}`
    const heading = row.category ? `${BOSS_CATEGORY_LABELS[row.category]} · ${row.group}` : row.group
    const group = groups.get(key) ?? { key, heading, rows: [] }
    group.rows.push(row)
    groups.set(key, group)
  }
  return [...groups.values()]
}

function matchesFilter(row: BossCaptureRow, filter: string): boolean {
  if (filter === '') return true
  const haystack = normalizeSearchText(`${row.name} ${row.shortCode ?? ''} ${row.group} ${row.speciesId} ${hexId(row.speciesId)}`)
  return haystack.includes(filter)
}

function BossRow({
  row,
  isDisabled,
  onToggle
}: Readonly<{ row: BossCaptureRow; isDisabled: boolean; onToggle: (isOn: boolean) => void }>) {
  return (
    <li className="boss-row">
      <label className="boss-row-label">
        <input
          type="checkbox"
          checked={isCaptured(row.state)}
          disabled={isDisabled}
          onChange={(event) => onToggle(event.target.checked)}
        />
        <span className="boss-row-name">{row.name}</span>
        {row.shortCode && <span className="faint small">{row.shortCode}</span>}
      </label>
      <span className="boss-row-id faint small" title={`Species ID ${row.speciesId} (${hexId(row.speciesId)} in arcdps.ini)`}>
        {row.speciesId}
      </span>
      <span className={STATE_BADGE_CLASS[row.state]}>{STATE_LABELS[row.state]}</span>
    </li>
  )
}

function AddCustomIdForm({ isDisabled, onAdd }: Readonly<{ isDisabled: boolean; onAdd: (id: number, label: string) => void }>) {
  const idFieldId = useId()
  const labelFieldId = useId()
  const [idText, setIdText] = useState('')
  const [label, setLabel] = useState('')
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const [id] = parseSpeciesIds(idText.trim())
    if (id === undefined || idText.trim().split(/[\s,;]+/).length !== 1) {
      setError('Enter one species ID, e.g. 15438 or 0x3C4E.')
      return
    }
    setError(null)
    onAdd(id, findBoss(id) ? '' : label.trim())
    setIdText('')
    setLabel('')
  }

  return (
    <form className="boss-add-form" onSubmit={handleSubmit}>
      <div className="boss-add-field">
        <label htmlFor={idFieldId} className="small">
          Species ID
        </label>
        <input id={idFieldId} className="field-input" value={idText} placeholder="15438 or 0x3C4E" disabled={isDisabled} onChange={(event) => setIdText(event.target.value)} />
      </div>
      <div className="boss-add-field boss-add-field--grow">
        <label htmlFor={labelFieldId} className="small">
          Name (optional)
        </label>
        <input id={labelFieldId} className="field-input" value={label} maxLength={80} placeholder="e.g. Practice target" disabled={isDisabled} onChange={(event) => setLabel(event.target.value)} />
      </div>
      <button type="submit" className="btn btn--secondary" disabled={isDisabled || idText.trim() === ''}>
        Add boss
      </button>
      {error && (
        <p className="error-text boss-add-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

/**
 * Edits arcdps's extra and ignored species IDs as a list of named bosses. The parent keys it by the saved
 * lists, so a successful save (or an external change) starts a fresh draft.
 */
export function BossListEditor({ saved, isDisabled, isSaving, onSave }: Readonly<BossListEditorProps>) {
  const filterId = useId()
  const [draft, setDraft] = useState<Draft>({
    userIds: [...saved.userIds],
    ignoreIds: [...saved.ignoreIds],
    customBossNames: { ...saved.customBossNames }
  })
  const [filter, setFilter] = useState('')
  const [scope, setScope] = useState<Scope>('all')

  const rows = buildCaptureRows(draft.userIds, draft.ignoreIds, draft.customBossNames)
  const normalizedFilter = normalizeSearchText(filter.trim())
  const visible = rows.filter((row) => (scope === 'all' || isCaptured(row.state)) && matchesFilter(row, normalizedFilter))
  const capturedCount = rows.filter((row) => isCaptured(row.state)).length
  const isDirty =
    !sameIds(draft.userIds, saved.userIds) ||
    !sameIds(draft.ignoreIds, saved.ignoreIds) ||
    JSON.stringify(draft.customBossNames) !== JSON.stringify(saved.customBossNames)

  function toggle(speciesId: number, isOn: boolean) {
    setDraft((current) => ({ ...current, ...setCaptured(current, speciesId, isOn) }))
  }

  function addCustom(speciesId: number, label: string) {
    setDraft((current) => ({
      ...setCaptured(current, speciesId, true),
      customBossNames: label ? { ...current.customBossNames, [String(speciesId)]: label } : current.customBossNames
    }))
  }

  return (
    <div className="card card--padded boss-editor">
      <div className="boss-editor-toolbar">
        <FilterField id={filterId} label="Filter bosses" value={filter} onChange={setFilter} className="boss-editor-filter" />
        <SegmentedControl label="Show" options={SCOPE_OPTIONS} value={scope} onChange={setScope} size="small" />
        <span className="faint small">{capturedCount} captured</span>
      </div>

      {visible.length === 0 ? (
        <p className="muted">No bosses match this filter.</p>
      ) : (
        groupRows(visible).map((group) => (
          <section key={group.key} className="boss-group" aria-label={group.heading}>
            <h3 className="section-label">{group.heading}</h3>
            <ul className="boss-list">
              {group.rows.map((row) => (
                <BossRow key={row.speciesId} row={row} isDisabled={isDisabled} onToggle={(isOn) => toggle(row.speciesId, isOn)} />
              ))}
            </ul>
          </section>
        ))
      )}

      <AddCustomIdForm isDisabled={isDisabled} onAdd={addCustom} />

      <div className="boss-editor-actions">
        <p className="faint small">
          Saving writes <code>boss_encounter_ids_user</code> and <code>boss_encounter_ids_ignore</code> in arcdps.ini and
          keeps a copy as arcdps.ini.bak.
        </p>
        <button
          type="button"
          className="btn btn--secondary"
          disabled={!isDirty || isSaving}
          onClick={() =>
            setDraft({ userIds: [...saved.userIds], ignoreIds: [...saved.ignoreIds], customBossNames: { ...saved.customBossNames } })
          }
        >
          Discard
        </button>
        <button type="button" className="btn btn--primary btn--compact" disabled={!isDirty || isDisabled || isSaving} onClick={() => onSave(draft)}>
          {isSaving ? 'Saving…' : 'Save to arcdps'}
        </button>
      </div>
    </div>
  )
}
