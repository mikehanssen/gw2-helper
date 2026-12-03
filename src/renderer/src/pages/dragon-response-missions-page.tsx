import { useMemo, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { useAchievements } from '@renderer/components/achievements/achievements-context.tsx'
import { LoadError } from '@renderer/components/ui/load-error.tsx'
import { ProgressBar } from '@renderer/components/ui/progress-bar.tsx'
import { RefreshButton } from '@renderer/components/ui/refresh-button.tsx'
import { SegmentedControl } from '@renderer/components/ui/segmented-control.tsx'
import { Skeleton } from '@renderer/components/ui/skeleton.tsx'
import { StatusCircle } from '@renderer/components/ui/status-circle.tsx'
import { relativeTime } from '@renderer/lib/account-format.ts'
import { useNow } from '@renderer/lib/use-now.ts'
import { useNavigation } from '@renderer/navigation/navigation-context.tsx'
import { useWiki } from '@renderer/wiki/wiki-context.tsx'
import { drmCompletionProgress, summarizeDrmInstances } from '@shared/dragon-response-missions.ts'
import type { DrmAchievementStatus, DrmInstanceProgress } from '@shared/dragon-response-missions.ts'
import { toWikiPagePath, toWikiUrl } from '@shared/wiki.ts'

type ShowFilter = 'missing' | 'all'

const SHOW_OPTIONS: readonly { value: ShowFilter; label: string }[] = [
  { value: 'missing', label: 'Missing' },
  { value: 'all', label: 'All' }
]
const SKELETON_INSTANCES = 4
const SKELETON_HEIGHT = 160

function AchievementLine({ status }: Readonly<{ status: DrmAchievementStatus }>) {
  const { navigate } = useNavigation()
  const { index } = useAchievements()
  const showsCount = !status.isDone && status.max > 1
  return (
    <li className={status.isDone ? 'drm-achievement drm-achievement--done' : 'drm-achievement'}>
      <StatusCircle status={status.isDone ? 'done' : status.current > 0 ? 'in-progress' : 'todo'} />
      <div className="drm-achievement-text">
        <button
          type="button"
          className="drm-achievement-name"
          title="Open in Achievements"
          onClick={() =>
            navigate({
              name: 'achievements',
              categoryId: index?.categoryIdByAchievementId.get(status.achievementId),
              achievementId: status.achievementId
            })
          }
        >
          {status.name}
        </button>
        {!status.isDone && <span className="faint small">{status.requirement}</span>}
        {status.missing.length > 0 && (
          <ul className="drm-missing" aria-label="Still needed">
            {status.missing.map((objective) => (
              <li key={objective} className="chip chip--muted">
                {objective}
              </li>
            ))}
          </ul>
        )}
      </div>
      {showsCount && (
        <span className="badge badge--accent">
          {status.current} / {status.max}
        </span>
      )}
    </li>
  )
}

function InstanceCard({ row, show }: Readonly<{ row: DrmInstanceProgress; show: ShowFilter }>) {
  const { open } = useWiki()
  const { instance, done, total } = row
  const visible = show === 'missing' ? row.achievements.filter((status) => !status.isDone) : row.achievements
  const isComplete = total > 0 && done === total
  const headingId = `drm-${instance.id}`

  return (
    <section aria-labelledby={headingId} className="card card--padded drm-instance">
      <div className="drm-instance-head">
        <div className="drm-instance-title">
          <h2 id={headingId} className="drm-instance-name">
            {instance.name}
          </h2>
          <span className="faint small">{instance.dragon}</span>
        </div>
        <span className={isComplete ? 'badge badge--done' : 'badge'}>
          {done} / {total}
        </span>
        <button
          type="button"
          className="icon-button"
          aria-label={`Open ${instance.name} on the wiki`}
          title="Open on the wiki"
          onClick={() => open(toWikiUrl(toWikiPagePath(instance.wikiPage)))}
        >
          <ExternalLink size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      <ProgressBar value={done} max={total} size={4} variant={isComplete ? 'gold' : 'accent'} label={`${instance.name} achievements`} />
      {visible.length === 0 ? (
        <p className="muted small">All achievements done.</p>
      ) : (
        <ul className="drm-achievements">
          {visible.map((status) => (
            <AchievementLine key={status.key} status={status} />
          ))}
        </ul>
      )}
    </section>
  )
}

export function DragonResponseMissionsPage() {
  const { catalog, progress, index, progressById } = useAchievements()
  const [show, setShow] = useState<ShowFilter>('missing')
  const now = useNow()

  const rows = useMemo(() => (index ? summarizeDrmInstances(index, progressById) : []), [index, progressById])
  const completion = useMemo(() => (index ? drmCompletionProgress(index, progressById) : null), [index, progressById])
  const totals = rows.reduce((acc, row) => ({ done: acc.done + row.done, total: acc.total + row.total }), { done: 0, total: 0 })
  const visibleRows = show === 'missing' ? rows.filter((row) => row.done < row.total) : rows

  return (
    <div className="page">
      <header className="page-header">
        <div className="page-header-text">
          <h1 className="page-title">Dragon Response Missions</h1>
          <p className="muted" aria-live="polite">
            {progress.data
              ? `${totals.done} of ${totals.total} instance achievements done · updated ${relativeTime(new Date(progress.data.fetchedAt), now)}`
              : 'Per-instance Champions achievements with your account progress.'}
          </p>
        </div>
        <RefreshButton isLoading={catalog.isLoading || progress.isLoading} onClick={progress.refresh} />
      </header>

      <LoadError subject="achievements" error={catalog.error} />
      <LoadError subject="your achievement progress" error={progress.error} />

      {completion && (
        <section className="card card--padded drm-completion" aria-label="Missions completed">
          <div className="section-head">
            <span className="section-label">Missions completed</span>
            <span className="faint small">
              {completion.nextName ? `Next: ${completion.nextName}` : 'All completion tiers reached'}
            </span>
          </div>
          <div className="drm-completion-value">
            {completion.current} / {completion.target}
          </div>
          <ProgressBar value={completion.current} max={completion.target} label="Missions completed" />
        </section>
      )}

      <div className="drm-toolbar">
        <SegmentedControl label="Show" options={SHOW_OPTIONS} value={show} onChange={setShow} size="small" />
      </div>

      {!index && !catalog.error && <Skeleton count={SKELETON_INSTANCES} height={SKELETON_HEIGHT} />}

      {index && visibleRows.length === 0 && <p className="muted">Every Dragon Response Mission achievement is done.</p>}

      <div className="drm-grid">
        {visibleRows.map((row) => (
          <InstanceCard key={row.instance.id} row={row} show={show} />
        ))}
      </div>
    </div>
  )
}
